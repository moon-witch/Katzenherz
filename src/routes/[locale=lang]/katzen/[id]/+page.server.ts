import { catalogue, toggle } from '$lib/server/catalogue'
import { error } from '@sveltejs/kit'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals, params }) => {
  const cat = (await catalogue(locals)).find((c) => c.id === params.id) ?? error(404)
  const gallery = cat.photo
    ? await locals.db.$client<
        { alt: string }[]
      >`select shot->>'alt' as alt from profile_publications r cross join lateral jsonb_array_elements(r.content->'gallery') with ordinality as images(shot,position) where revision=${cat.photo} order by position`
    : []
  return { cat: { ...cat, gallery: Array.from(gallery) } }
}
export const actions = { default: toggle }
