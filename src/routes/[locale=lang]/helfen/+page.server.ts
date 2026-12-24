import { results } from '$lib/server/content/campaigns'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals }) => {
  const sql = locals.db.$client
  const locale = locals.locale
  // Historical appeals have no verified payment terms. Link only to public reports.
  const reports = await sql<{ entry: string; title: string; language: string; place: string }[]>`
 select s.entry,coalesce(s.content->'translations'->${locale}::text->>'title',s.content->>'title') title,
 case when s.content->'translations' ? ${locale}::text then ${locale}::text else 'de' end as language,s.content->>'location' place
 from published_stories s where exists(select from story_revisions r where r.entry=s.entry and r.published is not null and r.review->>'archive'='regional' and r.review->>'appeal'='true')
 order by s.published desc,s.entry`
  return { campaigns: await results(sql).catch(() => null), reports: Array.from(reports) }
}
