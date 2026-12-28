import type { PageServerLoad } from './$types'
import { member } from '$lib/server/auth/member'
import { conversations } from '$lib/server/supporters/questions'
export const load: PageServerLoad = async ({ locals }) => {
  const owner = member(locals),
    sql = locals.db.$client
  const cats = await sql<
    { id: string; name: string | null; location: string }[]
  >`select a.id,a.name,l.name location from supporters s join animals a on s.animal=a.id join locations l on l.id=a."locationId"
 where s.person=${owner} and not a.memorial and has_access(${owner},a.id,null,now()) order by a.name,l.name`
  const [person] = await sql<
    { email: string; name: string }[]
  >`select email,name from users where id=${owner}`
  return {
    person,
    key: crypto.randomUUID(),
    cats: Array.from(cats),
    items: await conversations(sql, owner),
  }
}
