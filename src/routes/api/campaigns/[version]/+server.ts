import { error } from '@sveltejs/kit'
import { z } from 'zod'
import type { RequestHandler } from './$types'
export const GET: RequestHandler = async ({ locals, url, params }) => {
  const version = z.uuid().safeParse(params.version).data ?? error(404)
  const preview = url.searchParams.has('preview')
  const sql = locals.db.$client
  const [row] = preview
    ? await sql`select photo as key from kai_campaigns where version=${version} and ${locals.editor}::uuid is not null and (author=${locals.editor} or exists(select from campaigns where revision=${version}))`
    : await sql`select version as key from campaign_revisions r join campaigns c on c.revision=r.version where version=${version} and r.published is not null and photo is not null`
  if (!row?.key) error(404)
  const bytes = await locals.media.read(row.key, 1200, preview)
  return new Response(new Uint8Array(bytes), {
    headers: { 'content-type': 'image/webp', 'x-content-type-options': 'nosniff' },
  })
}
