import { published } from '$lib/server/stories'
import { member } from '$lib/server/giving'
import { contributions, period } from '$lib/server/impact'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals, url }) => {
  const user = member(locals)
  const sql = locals.db.$client
  const [clock] = await sql`select (now() at time zone 'Europe/Zurich')::date::text today`
  const range = period(url.searchParams, clock.today)
  return { story: await published(sql), range, ...(await contributions(sql, user, range)) }
}
