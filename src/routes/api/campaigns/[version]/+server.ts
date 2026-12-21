import { error } from '@sveltejs/kit'
import { z } from 'zod'
import type { RequestHandler } from './$types'
export const GET: RequestHandler = async ({ locals, url, params }) => {
  const version = z.uuid().safeParse(params.version).data ?? error(404)
  const preview = url.searchParams.has('preview')
  const sql = locals.db.$client
  const [row] = preview
    ? await sql`select photo as key from campaign_revisions where version=${version} and author=${locals.editor}`
    : await sql`select version as key from campaign_revisions r join campaigns c on c.revision=r.version where version=${version} and r.published is not null and photo is not null`
  if (!row?.key) error(404)
  const bytes = await locals.media.read(row.key, 1200, preview)
  return new Response(new Uint8Array(bytes), {
    headers: { 'content-type': 'image/webp', 'x-content-type-options': 'nosniff' },
  })
}
