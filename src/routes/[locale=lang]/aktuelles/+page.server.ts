import { redirect } from '@sveltejs/kit'
import { searchValues } from '$lib/navigation/browse'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals, url }) => {
  const locale = locals.locale
  const page = Number(searchValues(url.searchParams).page || 1)
  const size = 12
  const rows = await locals.db.$client<
    {
      total: number
      archiveOnly: boolean
      original: string | null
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
select *,bool_and(archive) over() "archiveOnly",count(*) over()::int total from (select m.animal id,null::uuid image,a.name title,m.published,'erinnerung' kind,false as fallback,false as archive,null::text excerpt,null::text location,null::text original from memorials m join animals a on a.id=m.animal where m.published is not null and a.memorial
 union all select entry,case when image then version end,coalesce(content->'translations'->${locale}::text->>'title',content->>'title'),published,'aktuelles',${locale}::text<>'de' and not (content->'translations' ? ${locale}::text),coalesce(content->>'source'='https://www.katzenherz.ch/blog/pirate' or content->>'source' like 'https://www.katzenherz.ch/kreta#%' or content->>'source' like 'https://www.katzenherz.ch/elefsiaathen#%',false),
 case when not image then left(coalesce(content->'translations'->${locale}::text->>'story',content->>'story'),241) end,
 content->>'location',case when content->>'source'='https://www.katzenherz.ch/blog/pirate' then '2025-10-21' end from published_stories) items order by archive,published desc,id,kind limit ${size} offset ${(page - 1) * size}`
  if (page > 1 && !rows.length) redirect(307, url.pathname)
  return {
    size,
    page,
    archiveOnly: rows[0]?.archiveOnly ?? false,
    total: rows[0]?.total ?? 0,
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
