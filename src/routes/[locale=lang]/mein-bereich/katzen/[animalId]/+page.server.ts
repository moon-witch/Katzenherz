import { accountAnimals } from '$lib/server/supporters/coverage'
import { member } from '$lib/server/auth/member'
import { uuid, visible } from '$lib/server/supporters/updates'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ params, locals, url }) => {
  const id = uuid(params.animalId)
  const feed = await visible(locals, { animal: id, search: url.searchParams })
  const [cat] = await locals.db.$client<
    { name: string | null; location: string; active: boolean; ask: boolean }[]
  >`select a.name,l.name as location,has_access(${locals.member},a.id,null,now()) as active,not a.memorial and has_access(${locals.member},a.id,null,now()) as ask from animals a join locations l on a."locationId"=l.id where a.id=${id}`
  const exchanges = await locals.db.$client<
    { id: string; question: string; answer: string | null; updated: string }[]
  >`
 select q.id, left(first.body,180) question,case when last.answer then left(last.body,240) end answer,q.updated
 from questions q join question_messages last on last.id=q.version
 join lateral (select body from question_messages where question=q.id and not answer order by sent desc limit 1) first on true
 where asker=${member(locals)} and animal=${id} order by updated desc limit 3`
  return {
    ...feed,
    exchanges: Array.from(exchanges),
    cat,
    id,
    cats: await accountAnimals(locals.db.$client, member(locals)),
  }
}
