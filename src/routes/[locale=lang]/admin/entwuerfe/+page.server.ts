import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals }) => {
  const sql = locals.db.$client
  const animals = await sql<
    { id: string; name: string | null; location: string }[]
  >`select a.id,a.name,l.name as location from animals a join locations l on a."locationId"=l.id where not a.memorial and exists(select from payment_orders o join mandates m on m.contract=o.id where o.animal=a.id) order by a.name`
  const drafts = await sql<
    { id: string; name: string | null; published: string | null; personal: boolean }[]
  >`select u.id,a.name,u.published,u.recipient is not null as personal from supporter_updates u join animals a on a.id=u.animal where u.author=${locals.editor} order by u.created desc`
  return { animals: Array.from(animals), drafts: Array.from(drafts) }
}
