import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals }) => {
  const rows = await locals.db.$client<
    { animal: string; name: string | null; published: string }[]
  >`select m.animal,a.name,m.published from memorials m join animals a on a.id=m.animal where m.published is not null and a.memorial order by m.published desc`
  return { stories: Array.from(rows) }
}
