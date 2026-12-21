import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals }) => {
  const rows = await locals.db.$client<
    { entry: string; title: string; published: string | null }[]
  >`select entry,content->>'title' title,published from story_revisions r where author=${locals.editor} and not exists(select from story_revisions n where n.previous=r.version) order by created desc`
  return { items: Array.from(rows) }
}
