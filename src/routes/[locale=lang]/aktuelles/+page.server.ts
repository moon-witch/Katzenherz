import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals }) => {
  const locale = locals.locale
  const rows = await locals.db.$client<
    {
      id: string
      image: string | null
      title: string | null
      published: string
      archive: boolean
      excerpt: string | null
      location: string | null
      kind: string
      fallback: boolean
    }[]
  >`
 select m.animal id,null::uuid image,a.name title,m.published,'erinnerung' kind,false as fallback,false as archive,null::text excerpt,null::text location from memorials m join animals a on a.id=m.animal where m.published is not null and a.memorial
 union all select entry,case when image then version end,coalesce(content->'translations'->${locale}::text->>'title',content->>'title'),published,'aktuelles',${locale}::text<>'de' and not (content->'translations' ? ${locale}::text),content->>'source' like 'https://www.katzenherz.ch/kreta#%' or content->>'source' like 'https://www.katzenherz.ch/elefsiaathen#%',
 case when not image then left(coalesce(content->'translations'->${locale}::text->>'story',content->>'story'),241) end,
 content->>'location' from published_stories order by published desc,id`
  return {
    stories: Array.from(rows, (row) => ({
      ...row,
      excerpt:
        row.excerpt && [...row.excerpt].length > 240
          ? [...row.excerpt]
              .slice(0, 240)
              .join('')
              .replace(/\s+\S*$/u, '') + '…'
          : row.excerpt,
    })),
  }
}
