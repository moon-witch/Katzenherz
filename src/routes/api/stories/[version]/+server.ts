import { error } from '@sveltejs/kit'
import { storyId } from '$lib/server/content/stories'
import type { RequestHandler } from './$types'
export const GET: RequestHandler = async ({ locals, url, params }) => {
  const version = storyId(params.version)
  const preview = url.searchParams.has('preview')
  const sql = locals.db.$client
  const [row] = preview
    ? await sql`select photo as key from kai_stories where version=${version} and ${locals.editor}::uuid is not null and (author=${locals.editor} or exists(select from published_stories where version=${version}))`
    : await sql`select version as key from published_stories where version=${version} and image`
  if (!row?.key) error(404)
  const bytes = await locals.media.read(row.key, Number(url.searchParams.get('w') ?? 1200), preview)
  return new Response(new Uint8Array(bytes), {
    headers: { 'content-type': 'image/webp', 'x-content-type-options': 'nosniff' },
  })
}
