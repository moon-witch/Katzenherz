import { error } from '@sveltejs/kit'
import { uuid } from '$lib/server/supporters/updates'
import { captions } from '$lib/account/captions'
import type { RequestHandler } from './$types'

export const GET: RequestHandler = async ({ locals, url, params, request }) => {
  const id = uuid(params.id)
  const sql = locals.db.$client
  const [row] =
    await sql`select photo,playback,bytes,duration,coalesce(content->'translations'->${url.searchParams.get('lang') ?? 'de'}::text->>'transcript',content->>'transcript') transcript from supporter_updates u where discarded is null and id=${id}
 and case when ${url.searchParams.has('preview')} then author=${locals.editor} else may_read_update(${locals.member},u) end`
  if (!row) error(404)
  const kind = url.searchParams.get('part') ?? 'photo'
  const headers = new Headers({ 'content-type': 'image/webp', 'x-content-type-options': 'nosniff' })
  if (kind === 'captions' && row.playback) {
    headers.set('content-type', 'text/vtt; charset=utf-8')
    return new Response(captions(row.transcript, row.duration), { headers })
  }
  let data: Uint8Array | undefined
  if (kind === 'photo' && row.photo)
    data = await locals.media.read(row.photo, Number(url.searchParams.get('w') ?? 1200), true)
  else if (kind === 'poster' && row.playback) data = await locals.media.poster(row.playback)
  else if (kind === 'video' && row.playback) headers.set('content-type', 'video/webm')
  else error(404)
  const size = data?.length ?? row.bytes
  headers.set('accept-ranges', 'bytes')
  const range = request.headers.get('range')
  let start = 0,
    end = size - 1
  if (range !== null) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range)
    start = match?.[1] ? Number(match[1]) : Math.max(0, size - Number(match?.[2]))
    if (match?.[1] && match[2]) end = Math.min(end, Number(match[2]))
    if (!match || start > end || start >= size) {
      headers.set('content-range', 'bytes */' + size)
      return new Response(null, { status: 416, headers })
    }
    headers.set('content-range', 'bytes ' + start + '-' + end + '/' + size)
  }
  headers.set('content-length', String(end - start + 1))
  const body =
    request.method === 'HEAD'
      ? null
      : data
        ? new Uint8Array(data.subarray(start, end + 1))
        : await locals.media.clip(row.playback, range ? 'bytes=' + start + '-' + end : undefined)
  return new Response(body, { status: range ? 206 : 200, headers })
}
