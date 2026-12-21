import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals }) => ({
  items: Array.from(
    await locals.db.$client<
      { id: string; title: string; draft: boolean; open: boolean; released: string | null }[]
    >`
 select c.id,coalesce(r.content->>'title',c.title) title,c.released,c.open and c.closes>now() as open,
 r.version is not null and r.published is null as draft
 from campaigns c left join campaign_revisions r on r.campaign=c.id
 and not exists(select from campaign_revisions n where n.campaign=c.id and n.previous=r.version)
 order by draft desc,open desc,c.closes desc,c.id`,
  ),
})
