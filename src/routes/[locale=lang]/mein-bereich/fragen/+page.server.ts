import type { PageServerLoad } from './$types'
import { member } from '$lib/server/payments/giving'
import { conversations } from '$lib/server/supporters/questions'
export const load: PageServerLoad = async ({ locals }) => {
  const owner = member(locals),
    sql = locals.db.$client
  const cats = await sql<
    { id: string; name: string | null; location: string }[]
  >`select a.id,a.name,l.name location from supporters s join animals a on s.animal=a.id join locations l on l.id=a."locationId"
 where s.person=${owner} and not a.memorial and has_access(${owner},a.id,null,now()) order by a.name,l.name`
  const notes = await sql<
    { id: string; name: string | null; location: string; published: string }[]
  >`select u.id,a.name,l.name location,u.published from supporter_updates u join animals a on a.id=u.animal join locations l on l.id=a."locationId" where u.recipient=${owner} and u.published<=now() and may_read_update(${owner},u) order by u.published desc,u.id desc`
  return {
    notes: Array.from(notes),
    cats: Array.from(cats),
    items: await conversations(sql, owner),
  }
}
