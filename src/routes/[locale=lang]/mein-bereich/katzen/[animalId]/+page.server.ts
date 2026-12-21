import { uuid, visible } from '$lib/server/updates'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ params, locals, url }) => {
  const id = uuid(params.animalId)
  const feed = await visible(locals, { animal: id, search: url.searchParams })
  const [cat] = await locals.db.$client<
    { name: string | null; location: string; active: boolean; ask: boolean }[]
  >`select a.name,l.name as location,has_access(${locals.member},a.id,null,now()) as active,not a.memorial and has_access(${locals.member},a.id,null,now()) as ask from animals a join locations l on a."locationId"=l.id where a.id=${id}`
  const cats = await locals.db.$client<
    { id: string; name: string | null; location: string }[]
  >`select a.id,a.name,l.name location from supporters s join animals a on a.id=s.animal join locations l on l.id=a."locationId"
  where s.person=${locals.member} and has_access(s.person,s.animal,null,now()) order by a.name,l.name,a.id`
  return { ...feed, cat, id, cats: Array.from(cats) }
}
