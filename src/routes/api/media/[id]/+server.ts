import { error } from '@sveltejs/kit'
import { extraPhotos } from '$lib/profile'
import { z } from 'zod'
import type { RequestHandler } from './$types'
export const GET: RequestHandler = async ({ locals, url, params }) => {
  const id = z.uuid().safeParse(params.id)
  if (!id.success) error(404)
  const preview = url.searchParams.has('preview')
  const shot = url.searchParams.get('shot')
  if (shot !== null && (preview || !extraPhotos.some((i) => String(i + 1) === shot))) error(404)
  const sql = locals.db.$client
  if (preview && !locals.editor) error(404)
  const [found] = preview
    ? await sql`select from profile_assets m where m.id=${id.data}
 and (exists(select from profile_drafts d where d.animal=m.animal and d.author=${locals.editor} and (d.asset=m.id or d.content->'gallery' @> jsonb_build_array(jsonb_build_object('asset',m.id))))
 or exists(select from profile_publications r join profiles p on p.id=r.revision where p."animalId"=m.animal and p.current and p.rights and p."publishedAt" is not null and (r.asset=m.id or r.content->'gallery' @> jsonb_build_array(jsonb_build_object('asset',m.id)))))`
    : await sql`select from profiles p join animals a on a.id=p."animalId" join profile_publications r on r.revision=p.id
 where coalesce(jsonb_array_length(r.content->'gallery'),0)>=${Number(shot)} and p.id=${id.data} and p.current and p.rights and p."publishedAt" is not null and a.listed and not a.memorial`
  if (!found) error(404)
  const bytes = await locals.media.read(
    shot ? id.data + '/' + shot : id.data,
    Number(url.searchParams.get('w') ?? 1200),
    preview,
  )
  return new Response(new Uint8Array(bytes), {
    headers: { 'content-type': 'image/webp', 'x-content-type-options': 'nosniff' },
  })
}
