import { catalogue, featured, toggle } from '$lib/server/catalogue'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals }) => ({
  report:
    (
      await locals.db.$client<
        { entry: string; title: string; language: string }[]
      >`select entry,coalesce(content->'translations'->${locals.locale}::text->>'title',content->>'title') title,case when content->'translations' ? ${locals.locale}::text then ${locals.locale}::text else 'de' end as language from published_stories where content->>'location' in ('Chania','Chania auf Kreta') order by published desc,entry limit 1`
    )[0] ?? null,
  deck: featured(await catalogue(locals, { featured: true, limit: 3 })),
})
export const actions = { default: toggle }
