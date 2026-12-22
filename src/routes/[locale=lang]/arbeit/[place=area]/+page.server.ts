import type { PageServerLoad } from './$types'
import { catalogue } from '$lib/server/catalogue'
import { messages } from '$lib/i18n'
export const load: PageServerLoad = async ({ locals, params }) => {
  const place = params.place
  const locations =
    place === 'chania' ? ['Chania', 'Chania auf Kreta'] : ['Peristeri', 'Peristeri bei Athen']
  const cats = (await catalogue(locals, { places: locations, limit: 6 }))
    .filter((c) => c.available && locations.includes(c.location))
    .map((c) => ({ name: c.name || messages[locals.locale].colony, id: c.id }))
  const rows = await locals.db.$client<
    { slug: string; title: string; fallback: boolean }[]
  >`select c.slug,coalesce(l.title,c.title) title,l.title is null and ${locals.locale}::text<>'de' as fallback
 from campaigns c left join campaign_revisions r on r.version=c.revision
 cross join lateral (select r.content->'translations'->${locals.locale}::text->>'title' title) l
 where c.released is not null and c.open and c.closes>now() order by c.closes,c.id`
  return { place, cats, campaigns: Array.from(rows) }
}
