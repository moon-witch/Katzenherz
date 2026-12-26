import { anchor, checkRevision } from './continuation'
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

export async function diary(
  locals: App.Locals,
  params: ReturnType<typeof query>,
  start = 0,
  after: string | null = null,
) {
  const { q, filter, page } = params
  const l = locals.locale
  const sql = locals.db.$client
  // Reuse Kai's published story selection. Prefer recent photography.
  const prior = start ? anchor(after) : null
  const rows = await sql<(Entry & { revision: string })[]>`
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
    ), matched as (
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
    ), ordered as (
    select *,(row_number() over w)::int as pos from matched
    window w as (order by featured desc,archive,original desc nulls last,published desc,id,kind rows between unbounded preceding and unbounded following))
    select *, (select md5(string_agg(kind||id::text||featured::text||published::text,',' order by pos)) from ordered) revision from ordered where ${prior?.id ?? null}::uuid is null or pos>(select pos from ordered where id=${prior?.id ?? null} and kind=${prior?.kind ?? null})
    order by pos limit ${size * (page - start)}`
  const last = rows.at(-1)
  checkRevision(prior, last?.revision)
  return {
    continuation: last ? [last.revision, last.id, last.kind].join('.') : null,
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
