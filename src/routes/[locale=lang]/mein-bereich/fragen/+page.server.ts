import { redirect } from '@sveltejs/kit'
import type { PageServerLoad } from './$types'
import { member } from '$lib/server/auth/member'
import { conversations } from '$lib/server/supporters/questions'
export const load: PageServerLoad = async ({ locals, url }) => {
  const owner = member(locals),
    sql = locals.db.$client
  const items = await conversations(sql, owner)
  const year = Number(url.searchParams.get('year'))
  if (year && url.searchParams.get('compose') === 'team') {
    const existing = items.find((q) => q.certificateYear === year && !q.closed)
    if (existing) redirect(303, locals.prefix + '/mein-bereich/fragen/kontakt/' + existing.id)
  }
  const animal = url.searchParams.get('animal')
  const [transfer] =
    url.searchParams.get('compose') === 'transfer' && animal
      ? await sql<
          { name: string | null; location: string }[]
        >`select a.name,l.name location from direct_donors d join direct_sponsorships s on s.donor=d.id join animals a on a.id=s.animal join locations l on l.id=a."locationId" where d.member=${owner} and s.animal::text=${animal}`
      : []
  const cats = await sql<
    { id: string; name: string | null; location: string }[]
  >`select a.id,a.name,l.name location from supporters s join animals a on s.animal=a.id join locations l on l.id=a."locationId"
 where s.person=${owner} and not a.memorial and has_access(${owner},a.id,null,now()) order by a.name,l.name`
  const [person] = await sql<
    { email: string; name: string }[]
  >`select email,name from users where id=${owner}`
  return {
    person,
    transfer: transfer ?? null,

    cats: Array.from(cats),
    items,
  }
}
