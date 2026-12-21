import { error } from '@sveltejs/kit'
import { uuid } from '$lib/server/updates'
import type { RequestHandler } from './$types'
export const GET: RequestHandler = async ({ locals, url, params, request }) => {
  const id = uuid(params.id)
  const sql = locals.db.$client
  const [row] = url.searchParams.has('preview')
    ? await sql`select photo from supporter_updates where id=${id} and author=${locals.editor}`
    : await sql`select photo from supporter_updates u where id=${id} and may_read_update(${locals.member},u)`
  if (!row?.photo) error(404)
  const bytes = await locals.media.read(row.photo, Number(url.searchParams.get('w') ?? 1200), true)
  const headers = new Headers({
    'content-type': 'image/webp',
    'accept-ranges': 'bytes',
    'x-content-type-options': 'nosniff',
  })
  const range = request.headers.get('range')
  if (!range) return new Response(new Uint8Array(bytes), { headers })
  const match = /^bytes=(\d*)-(\d*)$/.exec(range)
  const start = match?.[1] ? Number(match[1]) : Math.max(0, bytes.length - Number(match?.[2]))
  const end =
    match?.[1] && match[2] ? Math.min(bytes.length - 1, Number(match[2])) : bytes.length - 1
  if (!match || start > end || start >= bytes.length) {
    headers.set('content-range', 'bytes */' + bytes.length)
    return new Response(null, { status: 416, headers })
  }
  headers.set('content-range', 'bytes ' + start + '-' + end + '/' + bytes.length)
  return new Response(new Uint8Array(bytes.subarray(start, end + 1)), { status: 206, headers })
}
