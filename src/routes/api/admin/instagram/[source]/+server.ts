import { error } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
export const GET: RequestHandler = async ({ locals, params, url }) => {
  if (!locals.editor) error(403)
  const position = Number(url.searchParams.get('position'))
  if (!Number.isInteger(position) || position < 0 || position >= 20) error(404)
  const [post] = await locals.db
    .$client`select media from instagram_posts where source=${params.source} and closed is null`
  const key = post?.media[position]
  if (!key || !/^(video|photo):[a-f0-9-]{36}$/.test(key)) error(404)
  const [kind, id] = key.split(':')
  const video = kind === 'video'
  const bytes = new Uint8Array(
    video ? await locals.media.videoSource(id) : await locals.media.read(id, 480, true),
  )
  return new Response(bytes, {
    headers: {
      'cache-control': 'private, no-store',
      'content-type': video ? (bytes[0] === 26 ? 'video/webm' : 'video/mp4') : 'image/webp',
      'x-content-type-options': 'nosniff',
    },
  })
}
