import type { PageServerLoad } from './$types'
import { uuid } from '$lib/server/supporters/updates'
export const load: PageServerLoad = async ({ locals, url }) => {
  const sql = locals.db.$client
  const animal = url.searchParams.has('animal') ? uuid(url.searchParams.get('animal')) : null
  const [cat] = animal
    ? await sql<
        { name: string | null; location: string }[]
      >`select a.name,l.name location from animals a join locations l on a."locationId"=l.id where a.id=${animal}`
    : []
  const drafts = await sql<
    {
      id: string
      version: string
      excerpt: string
      name: string | null
      published: string | null
      personal: boolean
      image: boolean
      media: number
      created: string
      location: string
    }[]
  >`select u.id,u.version,left(u.content->>'story',140) excerpt,a.name,l.name as location,u.created,u.photo is not null as image,((u.photo is not null)::int+(u.video is not null)::int) as media,u.published,u.recipient is not null as personal from supporter_updates u join animals a on a.id=u.animal join locations l on a."locationId"=l.id where u.discarded is null and u.author=${locals.editor} and not exists(select from kai_withdrawals w where w.version=u.version)
    and (case when ${animal}::uuid is null then u.published is null and not a.memorial else u.animal=${animal} and u.published is not null end)
    order by coalesce(u.published,u.created) desc,u.id`
  return { cat, animal, drafts: Array.from(drafts) }
}
