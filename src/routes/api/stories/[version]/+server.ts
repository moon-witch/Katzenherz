import { error } from '@sveltejs/kit'
import { storyId } from '$lib/server/stories'
import type { RequestHandler } from './$types'
export const GET: RequestHandler = async ({ locals, url, params }) => {
  const version = storyId(params.version)
  const preview = url.searchParams.has('preview')
  const sql = locals.db.$client
  const [row] = preview
    ? await sql`select photo as key from story_revisions where version=${version} and author=${locals.editor}`
    : await sql`select version as key from published_stories where version=${version} and image`
  if (!row?.key) error(404)
  const bytes = await locals.media.read(row.key, Number(url.searchParams.get('w') ?? 1200), preview)
  return new Response(new Uint8Array(bytes), {
    headers: { 'content-type': 'image/webp', 'x-content-type-options': 'nosniff' },
  })
}
