import { catalogue, toggle } from '$lib/server/catalogue'
import { z } from 'zod'
import { error } from '@sveltejs/kit'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ depends, locals, params }) => {
  depends('member:favourites')
  const cat =
    (await catalogue(locals, { id: z.uuid().safeParse(params.id).data ?? error(404) }))[0] ??
    error(404)
  const gallery = cat.photo
    ? await locals.db.$client<
        { alt: string }[]
      >`select coalesce(shot->'translations'->>${cat.language}::text,t.translations->${cat.language}::text->'gallery'->>((position-1)::int),shot->>'alt') as alt
 from profile_publications r left join publication_translations t on t.kind='profile' and t.revision=r.revision cross join lateral jsonb_array_elements(r.content->'gallery') with ordinality as images(shot,position) where r.revision=${cat.photo} order by position`
    : []
  const names = await locals.db.$client<
    { display: string }[]
  >`select display from sponsor_names where animal=${cat.id} and pending is null order by consented,display`
  const managing = Boolean(
    locals.member &&
    (
      await locals.db
        .$client`select from open_sponsorships where payer=${locals.member} and animal=${cat.id} and status='paid'`
    ).length,
  )
  return {
    managing,
    names: names.map((n) => n.display),
    cat: { ...cat, gallery: Array.from(gallery) },
  }
}
export const actions = { default: toggle }
