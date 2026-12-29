// Read-only pre-enable rehearsal. No secrets, message bodies or arbitrary evidence labels in output.
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { z } from 'zod'
import { alerts } from './vault'
import { inventory } from './runtime.mjs'
import { verifyImage } from './images.mjs'

const revision = z.string().regex(/^[a-f0-9]{40}$/)
const digest = z.string().regex(/^sha256:[a-f0-9]{64}$/)
const image = z.object({ revision, id: digest, digest })
const running = z.object({ revision, id: digest, healthy: z.boolean(), started: z.iso.datetime() })
const time = z.iso.datetime()
const metrics = z.object({
  free: z.number().min(0).max(1),
  baseHours: z.number().nonnegative(),
  pendingMinutes: z.number().nonnegative(),
  archiveFailed: z.boolean(),
  leases: z.int().nonnegative(),
  failedJobs: z.int().nonnegative(),
})
const input = z
  .object({
    candidate: image,
    rollback: image,
    web: running,
    worker: running,
    restart: time,
    probes: z.array(z.object({ at: time, status: z.int().min(0).max(599) })),
    vault: z.object({ at: time, metrics }),
    alertsTested: z.boolean(),
    restoreVerified: z.boolean(),
    rollbackVerified: z.boolean(),
    mailEnabled: z.boolean(),
    paymentsEnabled: z.boolean(),
  })
  .partial()
type Evidence = z.infer<typeof input>
export function releaseReport(raw: unknown, now = Date.now()) {
  const evidence = input.parse(raw)
  const { candidate, rollback, web, worker, probes = [], vault } = evidence
  const problems: string[] = []
  const start = Date.parse(evidence.restart ?? '')
  if (!candidate) problems.push('missing candidate')
  if (!rollback || rollback.id === candidate?.id || rollback.revision === candidate?.revision)
    problems.push('missing or identical rollback')
  if (!Number.isFinite(start) || start > now) problems.push('invalid or missing restart')
  let latest = start
  for (const [role, service] of Object.entries({ web, worker })) {
    if (!service) {
      problems.push('missing ' + role)
      continue
    }
    if (service.revision !== candidate?.revision || service.id !== candidate?.id)
      problems.push(role + ' image mismatch')
    const started = Date.parse(service.started)
    if (!service.healthy || started < start || started > now)
      problems.push(role + ' stale or unhealthy')
    latest = Math.max(latest, started)
  }
  let previous = -Infinity,
    failureStart: number | undefined,
    downtime = 0,
    recovered: number | undefined
  for (const probe of probes) {
    const at = Date.parse(probe.at)
    if (at < start || at <= previous || at > now) problems.push('invalid probe order or time')
    previous = at
    if (probe.status !== 200) {
      failureStart ??= at
      recovered = undefined
    } else {
      if (failureStart !== undefined) downtime += at - failureStart
      failureStart = undefined
      if (at >= latest) recovered ??= at
    }
  }
  if (recovered === undefined || now - previous > 300000)
    problems.push('missing fresh post-restart success')
  if (!vault || Date.parse(vault.at) > now || now - Date.parse(vault.at) > 300000)
    problems.push('missing or stale vault evidence')
  if (vault)
    problems.push(
      ...alerts({
        ...vault.metrics,
        baseHours: vault.metrics.baseHours + (now - Date.parse(vault.at)) / 3600000,
      }),
    )
  for (const key of ['alertsTested', 'restoreVerified', 'rollbackVerified'] as const)
    if (evidence[key] !== true) problems.push(key + ' unconfirmed')
  for (const key of ['mailEnabled', 'paymentsEnabled'] as const)
    if (evidence[key] !== false) problems.push(key + ' unknown or enabled during rehearsal')
  return {
    ...evidence,
    observedInterruptionMs: recovered === undefined ? null : downtime,
    recoveryFromRestartMs:
      recovered !== undefined && Number.isFinite(start) ? recovered - start : null,
    problems: [...new Set(problems)],
    passed: problems.length === 0,
  }
}
const dockerInspect = (kind: string, ref: string) =>
  JSON.parse(
    execFileSync('docker', [kind, 'inspect', ref], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }),
  )[0]
// Optional host check. Compare immutable IDs directly, never trust a tag or stale dashboard state.
export function inspectHost(e: Evidence, web: string, worker: string, inspect = dockerInspect) {
  if (!e.candidate || !e.rollback || web === worker) throw Error('Missing host references')
  for (const item of [e.candidate, e.rollback]) {
    if (verifyImage(inspect('image', item.id), item.revision, item.digest) !== item.id)
      throw Error('Image changed')
  }
  const ids = new Set<string>()
  let mailEnabled = e.mailEnabled
  let paymentsEnabled = e.paymentsEnabled
  function service(name: string, entry: string) {
    if (!/^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(name)) throw Error('Invalid container')
    const c = inspect('container', name)
    if (!c.Id || ids.has(c.Id)) throw Error('Repeated container')
    ids.add(c.Id)
    const env = c.Config.Env as string[]
    const exact = (key: string, value: string) =>
      env.filter((v) => v.startsWith(key + '=')).length === 1 && env.includes(key + '=' + value)
    if (!exact('KH_STAGE', 'production') || !exact('KH_MAIL_APPROVED', 'rehearsal'))
      mailEnabled = true
    if (!exact('KH_PAUSED_CHECKOUTS', 'all')) paymentsEnabled = true
    const rev = env.find((x) => x.startsWith('KH_IMAGE_REVISION='))?.split('=')[1]
    return running.parse({
      revision: rev,
      id: c.Image,
      started: c.State.StartedAt,
      healthy:
        c.Config.Cmd?.[0] === 'node' &&
        c.Config.Cmd[1] === entry &&
        c.State.Running &&
        c.State.Health?.Status === 'healthy' &&
        env.includes('KH_EXPECTED_REVISION=' + rev),
    })
  }
  const current = {
    web: service(web, 'build/index.js'),
    worker: service(worker, 'build/worker.mjs'),
  }
  return { ...e, ...current, mailEnabled, paymentsEnabled }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    const [file, ...args] = process.argv.slice(2)
    if (args.length !== 0 && args.length !== 2) throw Error()
    const evidence = input.parse(JSON.parse(readFileSync(file, 'utf8')))
    const report = releaseReport(args.length ? inspectHost(evidence, args[0], args[1]) : evidence)
    const runtime = inventory(
      process.versions.node,
      execFileSync('pnpm', ['--version'], { encoding: 'utf8' }).trim(),
    )
    console.log(
      JSON.stringify({ runtime, source: args.length ? 'docker' : 'recorded', ...report }, null, 2),
    )
    if (!report.passed) process.exitCode = 1
  } catch {
    console.error(
      'Release report failed. Check evidence types, toolchain and host access privately.',
    )
    process.exitCode = 1
  }
}
