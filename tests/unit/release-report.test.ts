import { expect, test } from 'vitest'
import { releaseReport, inspectHost } from '../../ops/checks/release-report'
const now = Date.parse('2026-12-29T11:00:00Z')
const at = (seconds: number) => new Date(now + seconds * 1000).toISOString()
const image = (n: string) => ({
  revision: n.repeat(40),
  id: 'sha256:' + n.repeat(64),
  digest: 'sha256:' + n.repeat(64),
})
const service = { ...image('1'), started: at(-29), healthy: true }
const vault = {
  at: at(-5),
  metrics: {
    free: 0.4,
    baseHours: 4,
    pendingMinutes: 1,
    archiveFailed: false,
    leases: 0,
    failedJobs: 0,
  },
}
const evidence = {
  candidate: image('1'),
  rollback: image('2'),
  web: service,
  worker: service,
  vault,
  restart: at(-60),
  probes: [502, 503, 200].map((status, i) => ({ at: at(-50 + i * 20), status })),
  alertsTested: true,
  restoreVerified: true,
  rollbackVerified: true,
  mailEnabled: false,
  paymentsEnabled: false,
}
test('records transient failures without exposing unrelated inputs', () => {
  const r = releaseReport(
    { ...evidence, password: 'private', web: { ...service, token: 'private' } },
    now,
  )
  expect(r).toMatchObject({
    passed: true,
    observedInterruptionMs: 40000,
    recoveryFromRestartMs: 50000,
  })
  expect(JSON.stringify(r)).not.toContain('private')
})
test.each([
  {},
  { ...evidence, web: { ...service, id: image('3').id } },
  { ...evidence, worker: { ...service, revision: image('2').revision } },
  { ...evidence, worker: { ...service, started: at(-90) } },
  { ...evidence, vault: { ...vault, metrics: { ...vault.metrics, baseHours: 27 } } },
  { ...evidence, probes: [{ at: at(-40), status: 200 }] },
  { ...evidence, probes: [...evidence.probes, { at: at(-1), status: 503 }] },
  { ...evidence, mailEnabled: true },
  { ...evidence, alertsTested: false },
])('incomplete or unsafe evidence blocks rehearsal %#', (e) =>
  expect(releaseReport(e, now).passed).toBe(false),
)
test('the last successful probe must follow every failure and the latest restart', () => {
  const probes = [...evidence.probes, { at: at(-9), status: 502 }, { at: at(-6), status: 200 }]
  expect(releaseReport({ ...evidence, probes }, now)).toMatchObject({
    passed: true,
    recoveryFromRestartMs: 54000,
    observedInterruptionMs: 43000,
  })
  expect(releaseReport({ ...evidence, probes: [...probes, probes[4]] }, now).passed).toBe(false)
  expect(releaseReport({ ...evidence, probes }, now + 301000).passed).toBe(false)
})
test('host evidence replaces stale recorded service IDs and never prints environment values', () => {
  const inspect = (kind: string, ref: string) => {
    const item = ref === evidence.rollback.id ? evidence.rollback : evidence.candidate
    const Config = {
      Cmd: ['node', ref === 'worker' || ref === 'old' ? 'build/worker.mjs' : 'build/index.js'],
      Labels: {
        'org.opencontainers.image.revision': item.revision,
        'art.moonwitch.source': item.digest,
      },
      Env: [
        'KH_IMAGE_REVISION=' + item.revision,
        'KH_EXPECTED_REVISION=' + item.revision,
        'KH_MAIL_APPROVED=rehearsal',
        'KH_STAGE=production',
        'KH_PAUSED_CHECKOUTS=all',
        'PASSWORD=secret',
      ],
    }
    if (kind === 'image') return { Id: item.id, Config }
    if (ref === 'open') Config.Env.push('KH_PAUSED_CHECKOUTS=')
    if (ref === 'mail') Config.Env.push('KH_MAIL_APPROVED=yes')
    return {
      Id: ref,
      Image: ref === 'old' ? evidence.rollback.id : item.id,
      Config,
      State: { StartedAt: at(-20), Running: true, Health: { Status: 'healthy' } },
    }
  }
  expect(releaseReport(inspectHost(evidence, 'open', 'worker', inspect), now).passed).toBe(false)
  const good = inspectHost(evidence, 'web', 'worker', inspect)
  expect(releaseReport(good, now).passed).toBe(true)
  expect(releaseReport(inspectHost(evidence, 'worker', 'web', inspect), now).passed).toBe(false)
  expect(releaseReport(inspectHost(evidence, 'web', 'second-web', inspect), now).passed).toBe(false)
  expect(JSON.stringify(good)).not.toContain('secret')
  expect(releaseReport(inspectHost(evidence, 'web', 'old', inspect), now).passed).toBe(false)
  expect(releaseReport(inspectHost(evidence, 'mail', 'worker', inspect), now).passed).toBe(false)
  expect(() => inspectHost(evidence, 'web', 'worker', () => ({ Id: 'incorrect' }))).toThrow()
})
