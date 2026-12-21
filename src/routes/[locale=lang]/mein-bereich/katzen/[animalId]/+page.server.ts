import { uuid, visible } from '$lib/server/updates'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ params, locals }) => {
  const id = uuid(params.animalId)
  const posts = await visible(locals, id)
  const [cat] = await locals.db.$client<
    { name: string | null; location: string; active: boolean; ask: boolean }[]
  >`select a.name,l.name as location,has_access(${locals.member},a.id,null,now()) as active,not a.memorial and has_access(${locals.member},a.id,null,now()) as ask from animals a join locations l on a."locationId"=l.id where a.id=${id}`
  return { posts, cat, id }
}
