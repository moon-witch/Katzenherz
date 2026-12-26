import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals }) => {
  const rows = await locals.db.$client<
    {
      entry: string
      version: string
      title: string
      published: string | null
      created: string
      image: boolean
      region: string | null
      location: string
      byline: string
      excerpt: string
      approved: boolean
    }[]
  >`select entry,version,content->>'title' title,published,created,photo is not null as image,
  (select region from story_origin o where o.entry=r.entry) as region,content->>'location' as location,content->>'byline' as byline,
  left(content->>'story',220) || case when length(content->>'story')>220 then '…' else '' end as excerpt,
  approval is not null as approved
  from kai_stories r where author=${locals.editor} and not exists(select from kai_stories n where n.previous=r.version) order by created desc,entry`
  return { items: Array.from(rows) }
}
