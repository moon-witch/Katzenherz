import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals }) => {
  const locale = locals.locale
  const rows = await locals.db.$client<
    {
      id: string
      image: string | null
      title: string | null
      published: string
      kind: string
      fallback: boolean
    }[]
  >`
 select m.animal id,null::uuid image,a.name title,m.published,'erinnerung' kind,false as fallback from memorials m join animals a on a.id=m.animal where m.published is not null and a.memorial
 union all select entry,case when image then version end,coalesce(content->'translations'->${locale}::text->>'title',content->>'title'),published,'aktuelles',${locale}::text<>'de' and not (content->'translations' ? ${locale}::text) from published_stories order by published desc,id`
  return { stories: Array.from(rows) }
}
