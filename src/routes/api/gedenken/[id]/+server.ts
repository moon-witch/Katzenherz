import { error } from '@sveltejs/kit'
import { animalId, source } from '$lib/server/animals/memorial'
import type { RequestHandler } from './$types'
export const GET: RequestHandler = async ({ params, url, locals }) => {
  const id = animalId(params.id)
  const sql = locals.db.$client
  const preview = url.searchParams.has('preview')
  if (preview && !locals.editor) error(404)
  const key = preview
    ? (await source(sql, id)).asset
    : (
        await sql`select version from memorials where animal=${id} and published is not null and photo is not null`
      )[0]?.version
  if (!key) error(404)
  const bytes = await locals.media.read(key, Number(url.searchParams.get('w') ?? 1200), preview)
  return new Response(new Uint8Array(bytes), {
    headers: { 'content-type': 'image/webp', 'x-content-type-options': 'nosniff' },
  })
}
