import { accountAnimals } from '$lib/server/supporters/coverage'
import { member } from '$lib/server/payments/giving'
import { uuid, visible } from '$lib/server/supporters/updates'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ params, locals, url }) => {
  const id = uuid(params.animalId)
  const feed = await visible(locals, { animal: id, search: url.searchParams })
  const [cat] = await locals.db.$client<
    { name: string | null; location: string; active: boolean; ask: boolean }[]
  >`select a.name,l.name as location,has_access(${locals.member},a.id,null,now()) as active,not a.memorial and has_access(${locals.member},a.id,null,now()) as ask from animals a join locations l on a."locationId"=l.id where a.id=${id}`
  return { ...feed, cat, id, cats: await accountAnimals(locals.db.$client, member(locals)) }
}
