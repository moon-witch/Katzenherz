import { error } from '@sveltejs/kit'
import { z } from 'zod'
import type { RequestHandler } from './$types'
export const GET: RequestHandler = async ({ locals, url, params }) => {
  const id = z.uuid().safeParse(params.id)
  if (!id.success) error(404)
  const preview = url.searchParams.has('preview')
  const sql = locals.db.$client
  if (preview && !locals.editor) error(404)
  const [found] = preview
    ? await sql`select from profile_assets m where m.id=${id.data} and m.author=${locals.editor}
 and (exists(select from profile_drafts d where d.asset=m.id and d.author=m.author)
 or exists(select from profile_publications r join profiles p on p.id=r.revision where r.asset=m.id and p.current and p.author=m.author))`
    : await sql`select from profiles p join animals a on a.id=p."animalId" join profile_publications r on r.revision=p.id
 where p.id=${id.data} and p.current and p.rights and p."publishedAt" is not null and a.listed and not a.memorial`
  if (!found) error(404)
  const bytes = await locals.media.read(id.data, Number(url.searchParams.get('w') ?? 1200), preview)
  return new Response(new Uint8Array(bytes), {
    headers: { 'content-type': 'image/webp', 'x-content-type-options': 'nosniff' },
  })
}
