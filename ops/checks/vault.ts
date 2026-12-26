import { readFile, readdir, statfs, lstat } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { z } from 'zod'
import postgres from 'postgres'
import { recoverMedia } from '../../src/lib/server/media/history'

const entries = z
  .array(
    z
      .object({
        bucket: z.enum(['kh-public', 'kh-private', 'kh-staged']),
        key: z.string().min(1),
        checksum: z.string().regex(/^[0-9a-f]{64}$/),
      })
      .strict(),
  )
  .min(1)
export async function verifyMedia(root: string, input: unknown) {
  const items = entries.parse(input)
  const keys = new Set<string>()
  let bytes = 0
  for (const item of items) {
    const ref = item.bucket + '/' + item.key
    if (keys.has(ref)) throw Error('Ambiguous media version')
    keys.add(ref)
    bytes += (await recoverMedia(root, item.bucket, item.key, item.checksum)).length
  }
  return { objects: keys.size, bytes }
}
export function alerts(metrics: {
  free: number
  baseHours: number
  pendingMinutes: number
  archiveFailed: boolean
  leases: number
  failedJobs: number
}) {
  return [
    ...(!Number.isFinite(metrics.free) || metrics.free < 0.15 ? ['low storage'] : []),
    ...(!Number.isFinite(metrics.baseHours) || metrics.baseHours > 26 || metrics.baseHours < 0
      ? ['base missing or stale']
      : []),
    ...(metrics.pendingMinutes > 5 || metrics.archiveFailed ? ['WAL archiving'] : []),
    ...(metrics.leases ? ['leases outstanding'] : []),
    ...(metrics.failedJobs ? ['failed jobs'] : []),
  ]
}
async function inspect(vault: string, media: string) {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 })
  try {
    const [state] =
      await sql`select last_failed_time is not null and (last_archived_time is null or last_failed_time>last_archived_time) as failed,
 (select count(*)::int from jobs where done is null and lease is not null) leases,
 (select count(*)::int from jobs where done is null and attempts>=5) exhausted,
 (select coalesce(extract(epoch from now()-min(modification))/60,0)::float8 from pg_ls_archive_statusdir() where name like '%.ready') lag from pg_stat_archiver`
    const space = await Promise.all(
      [vault, media].map(async (p) => {
        const s = await statfs(p)
        return s.bavail / s.blocks
      }),
    )
    const dir = join(vault, 'base')
    const bases = (await readdir(dir, { withFileTypes: true }))
      .filter((d) => d.isDirectory() && /^\d{8}T\d{6}Z$/.test(d.name))
      .map((d) => d.name)
      .sort()
    const latest = bases.at(-1)
    const age = latest
      ? (Date.now() - (await lstat(join(dir, latest, 'backup_manifest'))).mtimeMs) / 3600000
      : Infinity
    const metrics = {
      free: Math.min(...space),
      baseHours: age,
      pendingMinutes: state.lag,
      archiveFailed: state.failed,
      leases: state.leases,
      failedJobs: state.exhausted,
    }
    const warnings = alerts(metrics)
    console.log(JSON.stringify({ metrics, warnings }))
    if (warnings.length) process.exitCode = 1
  } finally {
    await sql.end()
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [, , mode, path, manifest] = process.argv
  try {
    if (mode === 'media')
      console.log(await verifyMedia(path, JSON.parse(await readFile(manifest, 'utf8'))))
    else if (mode === 'drain' && process.env.DATABASE_URL && path && manifest)
      await inspect(path, manifest)
    else throw Error()
  } catch {
    console.error(
      'Vault verification failed. Check access, mounted volumes and manifest privately.',
    )
    process.exitCode = 1
  }
}
