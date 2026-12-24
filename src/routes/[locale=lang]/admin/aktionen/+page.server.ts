import { results } from '$lib/server/content/campaigns'
import type { PageServerLoad } from './$types'

export const load: PageServerLoad = async ({ locals, url }) => {
  const sql = locals.db.$client
  const [published, drafts] = await Promise.all([
    results(sql),
    sql<
      {
        id: string
        title: string
        purpose: string
        target: number
        closes: string
        version: string
        image: boolean
        approved: boolean
      }[]
    >`select r.campaign id,r.content->>'title' title,r.content->>'purpose' purpose,r.target,r.closes,r.version,r.photo is not null as image,r.approval is not null as approved
 from kai_campaigns r where r.author=${locals.editor} and r.published is null
 and not exists(select from kai_campaigns n where n.campaign=r.campaign and n.previous=r.version)
 order by r.created desc,r.campaign`,
  ])
  const changes = new Map(drafts.map((d) => [d.id, d]))
  const liveIds = new Set(published.map((c) => c.id))
  return {
    manage: url.searchParams.get('manage') === '1',
    items: [
      ...Array.from(drafts)
        .filter((d) => !liveIds.has(d.id))
        .map((d) => ({ ...d, live: null, draft: true })),
      ...published.map((live) => ({
        id: live.id,
        title: live.title,
        purpose: live.purpose,
        target: live.target,
        closes: live.closes,
        live,
        draft: changes.has(live.id),
        approved: changes.get(live.id)?.approved ?? false,
        version: live.revision,
        image: live.image,
      })),
    ],
  }
}
