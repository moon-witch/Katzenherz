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
      location: string
      byline: string
      excerpt: string
      approved: boolean
    }[]
  >`select entry,version,content->>'title' title,published,created,photo is not null as image,
  content->>'location' as location,content->>'byline' as byline,
  left(content->>'story',220) || case when length(content->>'story')>220 then '…' else '' end as excerpt,
  approval is not null as approved
  from story_revisions r where author=${locals.editor} and not exists(select from story_revisions n where n.previous=r.version) order by created desc,entry`
  return { items: Array.from(rows) }
}
