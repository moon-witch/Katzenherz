import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals, url }) => {
  const rows = await locals.db.$client<
    {
      id: string
      name: string | null
      location: string
      draft: boolean
      listed: boolean
      live: boolean
    }[]
  >`
 select coalesce(d.animal,a.id) as id,coalesce(d.content->>'name',a.name) as name,
 coalesce(d.content->>'location',l.name) as location,d.animal is not null as draft,a.listed,a.id is not null as live
 from animals a full join (select * from profile_drafts where author=${locals.editor}) d on a.id=d.animal
 left join locations l on l.id=a."locationId" where not coalesce(a.memorial,false)
 order by d.updated desc nulls last,a.name,a.id`
  const hidden = url.searchParams.get('hidden') === '1'
  return { hidden, records: Array.from(rows).filter((r) => !hidden || (r.live && !r.listed)) }
}
