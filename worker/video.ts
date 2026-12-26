import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import type { Sql } from 'postgres'
import { storage } from '../src/lib/server/media/storage'

async function convert(source: Buffer) {
  const cwd = await mkdtemp(join(tmpdir(), 'kh-video-'))
  try {
    const format =
      source.toString('ascii', 4, 8) === 'ftyp'
        ? 'mov'
        : source.subarray(0, 4).toString('hex') === '1a45dfa3'
          ? 'matroska'
          : null
    if (!format) return null
    await writeFile(join(cwd, 'source'), source)
    const { stdout } = await promisify(execFile)(
      'ffmpeg',
      [
        '-nostdin',
        '-v',
        'error',
        '-xerror',
        '-max_alloc',
        '67108864',
        '-threads',
        '2',
        '-filter_threads',
        '1',
        '-protocol_whitelist',
        'file',
        '-max_pixels',
        '16777216',
        '-f',
        format,
        '-i',
        'source',
        '-map',
        '0:V:0',
        '-map',
        '0:a:0?',
        '-map_metadata',
        '-1',
        '-map_chapters',
        '-1',
        '-t',
        '61',
        '-vf',
        "fps=24,scale='min(960,iw)':'min(720,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1",
        '-pix_fmt',
        'yuv420p',
        '-c:v',
        'libvpx-vp9',
        '-deadline',
        'realtime',
        '-cpu-used',
        '6',
        '-threads',
        '2',
        '-b:v',
        '900k',
        '-c:a',
        'libopus',
        '-b:a',
        '64k',
        '-ac',
        '2',
        '-fs',
        '12582912',
        '-progress',
        'pipe:1',
        'clip.webm',
        '-map',
        '0:V:0',
        '-map_metadata',
        '-1',
        '-frames:v',
        '1',
        '-vf',
        'scale=640:-2',
        '-c:v',
        'libwebp',
        'poster.webp',
      ],
      { cwd, timeout: 30000, killSignal: 'SIGKILL', maxBuffer: 65536 },
    )
    // FFmpeg's final timestamp can belong to the single-frame poster.
    const frames = Number([...stdout.matchAll(/^frame=(\d+)$/gm)].at(-1)?.[1])
    const duration = Math.round((frames * 1000) / 24)
    const clip = await readFile(join(cwd, 'clip.webm')),
      poster = await readFile(join(cwd, 'poster.webp'))
    if (!duration || duration > 60000 || !clip.length || clip.length >= 12582912 || !poster.length)
      return null
    return { clip, poster, duration }
  } catch (e) {
    if (
      e instanceof Error &&
      'stderr' in e &&
      'code' in e &&
      typeof e.code === 'number' &&
      /invalid data found|moov atom not found|matches no streams|invalid nal unit|error while decoding|ebml header parsing failed/i.test(
        String(e.stderr),
      )
    )
      return null
    throw e
  } finally {
    await rm(cwd, { recursive: true, force: true })
  }
}

export async function processVideo(
  sql: Sql,
  operation: string,
  media: Pick<ReturnType<typeof storage>, 'videoSource' | 'storeClip'>,
  signal: AbortSignal,
  transcode = convert,
) {
  const video = operation.slice('video:'.length)
  const [row] =
    await sql`select "videoChecksum" as checksum from supporter_updates where video=${video} and playback is null and not rejected and published is null and discarded is null`
  if (!row) return

  const source = Buffer.from(await media.videoSource(video))
  signal.throwIfAborted()
  if (createHash('sha256').update(source).digest('hex') !== row.checksum)
    throw Error('Stored video checksum mismatch')
  const result = await transcode(source)
  signal.throwIfAborted()
  if (!result) {
    await sql`update supporter_updates set rejected=true where video=${video} and playback is null and published is null and discarded is null`
    return
  }
  const id = crypto.randomUUID()
  await sql`insert into clip_staging(id)values(${id})`
  await media.storeClip(id, result.clip, result.poster)
  signal.throwIfAborted()
  await sql.begin(async (tx) => {
    const [stage] =
      await tx`select id from clip_staging where id=${id} and cleanup is null for update`
    if (!stage) throw Error('Clip expired')
    const [attached] =
      await tx`update supporter_updates set playback=${id},duration=${result.duration},bytes=${result.clip.length},version=gen_random_uuid()
    where video=${video} and "videoChecksum"=${row.checksum} and playback is null and not rejected and published is null and discarded is null returning id`
    if (attached) await tx`delete from clip_staging where id=${id}`
  })
}

export async function expireClips(sql: Sql, media: Pick<ReturnType<typeof storage>, 'eraseClip'>) {
  const rows =
    await sql`with candidates as (select id from clip_staging s where due<=now() and not exists(select from supporter_updates where playback=s.id) order by due limit 5 for update skip locked)
 update clip_staging s set cleanup=gen_random_uuid(),due=now()+interval '1 hour' from candidates c where c.id=s.id returning s.id,s.cleanup`
  for (const row of rows) {
    await media.eraseClip(row.id)
    await sql`delete from clip_staging where id=${row.id} and cleanup=${row.cleanup}`
  }
}
