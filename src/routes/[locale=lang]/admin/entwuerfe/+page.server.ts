import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals }) => {
  const sql = locals.db.$client
  const animals = await sql<
    { id: string; name: string | null; location: string; active: boolean }[]
  >`select a.id,a.name,l.name as location,exists(select from supporters o where o.animal=a.id and has_access(o.person,a.id,null,now())) active from animals a join locations l on a."locationId"=l.id where not a.memorial order by a.name,l.name,a.id`
  const drafts = await sql<
    {
      id: string
      name: string | null
      published: string | null
      personal: boolean
      image: boolean
      media: number
      created: string
      location: string
    }[]
  >`select u.id,a.name,l.name as location,u.created,u.photo is not null as image,((u.photo is not null)::int+(u.video is not null)::int) as media,u.published,u.recipient is not null as personal from supporter_updates u join animals a on a.id=u.animal join locations l on a."locationId"=l.id where u.discarded is null and u.author=${locals.editor} order by u.created desc`
  return { animals: Array.from(animals), drafts: Array.from(drafts) }
}
