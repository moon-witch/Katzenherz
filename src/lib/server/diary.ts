import { searchValues } from '$lib/navigation/browse'

export const size = 12

export function query(params: URLSearchParams) {
  const { q = '', page = '1' } = searchValues(params)
  const filter = params.get('filter') ?? ''
  return {
    q,
    filter: ['crete', 'athens', 'memory', 'archive'].includes(filter) ? filter : '',
    page: Number(page),
  }
}

type Entry = {
  id: string
  kind: 'aktuelles' | 'erinnerung'
  published: string
  title: string
  location: string | null
  image: string | null
  alt: string | null
  archive: boolean
  original: string | null
  fallback: boolean
  excerpt: string | null
  featured: boolean
  total: number
}

export async function diary(locals: App.Locals, params: ReturnType<typeof query>, start = 0) {
  const { q, filter, page } = params
  const l = locals.locale
  const sql = locals.db.$client
  // Reuse Kai's published story selection. Prefer recent photography.
  const rows = await sql<Entry[]>`
    with entries as (
      select entry id,'aktuelles' kind,published,content->>'location' location,
        coalesce(content->'translations'->${l}::text,content) as copy,
        case when image then version end image,
        ${l}::text<>'de' and not (content->'translations' ? ${l}::text) as fallback,
        archived as archive,original,region,
        content->>'byline' byline
      from published_stories
      union all
      select m.animal,'erinnerung',m.published,null,jsonb_build_object('title',a.name),null,false,false,null,null,null
      from memorials m join animals a on a.id=m.animal where m.published is not null and a.memorial and public_animal('memorial',a.id,m.version,${locals.fixtures})
    ), lead as (
      select image from entries where image is not null and ${!filter && !q}
      order by (image::text=(select selection->>'story' from kai_compositions where published is not null order by published desc limit 1)) desc nulls last,
        archive,original desc nulls last,published desc,id limit 1
    )
    select id,kind,published,location,image,archive,original,fallback,copy->>'title' title,
       copy->>'alt' alt,left(copy->>'story',281) excerpt,
       coalesce(image=(select image from lead),false) featured,count(*) over()::int total
    from entries
    where strpos(lower(concat_ws(' ',copy->>'title',location,byline,copy->>'story')),lower(${q}))>0
      and case ${filter}::text
      when 'archive' then archive
      when 'memory' then kind='erinnerung'
      when 'crete' then region='crete'
      when 'athens' then region='athens'
      else true end
    order by featured desc,archive,original desc nulls last,published desc,id,kind
    limit ${size * (page - start)} offset ${size * start}`
  return {
    total: rows[0]?.total ?? 0,
    stories: rows.map((row) => {
      const limit = row.featured ? 280 : row.image ? 140 : 220
      const text = Array.from(row.excerpt?.trim() ?? '')
      return {
        ...row,
        excerpt:
          text.length > limit
            ? text
                .slice(0, limit)
                .join('')
                .replace(/\s+\S*$/u, '') + '…'
            : text.join(''),
      }
    }),
  }
}
