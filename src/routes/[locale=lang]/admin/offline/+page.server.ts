import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals }) => {
  const animals = await locals.db.$client<
    { id: string; name: string | null; location: string }[]
  >`select a.id,a.name,l.name location from animals a join locations l on a."locationId"=l.id where not a.memorial order by a.name,l.name,a.id`
  return { owner: locals.editor!, animals: Array.from(animals) }
}
