import type { Sql, TransactionSql } from 'postgres'
import { z } from 'zod'
import { handle } from './instagram'
type Media = Pick<App.Locals['media'], 'prepare' | 'uploadVideo'>
class Unsupported extends Error {}
class Expired extends Error {}
const graph = 'https://graph.instagram.com/v24.0/'
const remote = z.string().regex(/^\d+$/)
const part = z.object({ media_type: z.enum(['VIDEO', 'IMAGE']), media_url: z.url() })
const entry = z.object({
  id: remote,
  caption: z.string().optional(),
  timestamp: z
    .string()
    .transform((s) => new Date(s))
    .pipe(z.date()),
  media_type: z.enum(['VIDEO', 'IMAGE', 'CAROUSEL_ALBUM']),
  media_url: z.url().optional(),
  children: z.object({ data: part.array().min(1).max(20) }).optional(),
})
const page = z.object({
  data: entry.array(),
  paging: z
    .object({ next: z.string().optional(), cursors: z.object({ after: z.string() }).optional() })
    .optional(),
})

async function request(
  path: string,
  params: Record<string, string>,
  token: string,
  send: typeof fetch,
) {
  const res = await send(graph + path + '?' + new URLSearchParams(params), {
    headers: { authorization: 'Bearer ' + token },
    redirect: 'error',
    signal: AbortSignal.timeout(12000),
  })
  const body = await res.json()
  if ([401, 403].includes(res.status) || body?.error?.code === 190) throw new Expired()
  if (!res.ok) throw Error('Instagram unavailable')
  return body
}
async function account(token: string, send: typeof fetch) {
  const data = await request('me', { fields: 'user_id,username' }, token, send)
  if (data.username?.toLowerCase() !== handle) throw new Expired()
  return remote.parse(data.user_id ?? data.id)
}
export async function connect(tx: TransactionSql, token: string, send: typeof fetch = fetch) {
  const id = await account(token, send)
  await tx`insert into instagram_account(handle,activated)values(${handle},now()) on conflict do nothing`
  const [row] =
    await tx`insert into kai_instagram(handle,remote)values(${handle},${id}) on conflict(handle) do update set denied=false,cursor=null,started=null where kai_instagram.remote=excluded.remote returning remote`
  if (!row) throw new Expired()
}
export async function capture(media: Media, file: File) {
  if (!file.size || file.size > 8 * 1024 * 1024) throw new Unsupported()
  const header = Buffer.from(await file.slice(0, 12).arrayBuffer())
  if (header.toString('ascii', 4, 8) === 'ftyp' || header.toString('hex', 0, 4) === '1a45dfa3')
    return 'video:' + (await media.uploadVideo(file)).id
  return 'photo:' + (await media.prepare(file)).id
}
async function download(url: string, send: typeof fetch) {
  const parsed = new URL(url)
  if (
    parsed.protocol !== 'https:' ||
    parsed.port ||
    parsed.username ||
    parsed.password ||
    !/\.(cdninstagram\.com|fbcdn\.net)$/.test(parsed.hostname)
  )
    throw new Unsupported()
  const res = await send(parsed, { redirect: 'error', signal: AbortSignal.timeout(15000) })
  if ([403, 404, 410].includes(res.status)) throw new Unsupported()
  if (!res.ok || !res.body) throw Error('Media unavailable')
  const chunks: Uint8Array<ArrayBuffer>[] = []
  let size = 0
  const reader = res.body.getReader()
  while (true) {
    const { value: part, done } = await reader.read()
    if (done) break
    size += part.length
    if (size > 8388608) {
      await reader.cancel()
      throw new Unsupported()
    }
    chunks.push(new Uint8Array(part))
  }
  return new File(chunks, 'import')
}
// Only one page per transaction. A failed page never advances the checkpoint.
export async function pull(sql: Sql, token: string, media: Media, send: typeof fetch = fetch) {
  try {
    return await sql.begin(async (tx) => {
      const [state] =
        await tx`select * from kai_instagram where handle=${handle} and not denied for update skip locked`
      if (!state) return false
      if ((await account(token, send)) !== state.remote) throw new Expired()
      const start = state.started ?? new Date()
      const since = Math.max(
        +new Date(state.activated),
        state.synced ? +new Date(state.synced) - 86400000 : 0,
      )
      const batch = page.parse(
        await request(
          state.remote + '/media',
          {
            fields: 'id,caption,timestamp,media_type,media_url,children{media_type,media_url}',
            limit: '10',
            since: String(Math.floor(since / 1000)),
            ...(state.cursor ? { after: state.cursor } : {}),
          },
          token,
          send,
        ),
      )
      for (const item of batch.data) {
        const source = 'meta-' + item.id
        if (
          +item.timestamp < since ||
          (await tx`select from instagram_posts where source=${source}`).length
        )
          continue
        const parts =
          item.media_type === 'CAROUSEL_ALBUM'
            ? item.children?.data
            : item.media_url
              ? [part.parse(item)]
              : []

        const keys: string[] = []
        if (!parts?.length) keys.push('unavailable')
        for (const piece of parts ?? []) {
          try {
            const file = await download(piece.media_url, send)
            const key = await capture(media, file)
            if (key.startsWith('video:') !== (piece.media_type === 'VIDEO')) throw new Unsupported()
            keys.push(key)
          } catch (e) {
            if (
              e instanceof Unsupported ||
              (e && typeof e === 'object' && 'status' in e && e.status === 422)
            )
              keys.push('unavailable')
            else throw e
          }
        }
        const kind =
          item.media_type === 'VIDEO' ? 'reel' : item.media_type === 'IMAGE' ? 'image' : 'carousel'
        await tx`insert into instagram_posts(source,handle,posted,caption,kind,media)values(${source},${handle},${item.timestamp},${item.caption ?? ''},${kind},${keys}) on conflict do nothing`
      }
      const next = batch.paging?.next ? batch.paging.cursors?.after : null
      if (next === undefined || (next && next === state.cursor)) throw Error('Invalid continuation')
      await tx`update kai_instagram set cursor=${next},started=${next ? start : null},synced=coalesce(${next ? null : start}::timestamptz,synced) where handle=${handle}`
      return !!next
    })
  } catch (e) {
    if (e instanceof Expired) await sql`update kai_instagram set denied=true where handle=${handle}`
    throw Error('Instagram unavailable')
  }
}
