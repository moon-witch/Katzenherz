import { fail } from '@sveltejs/kit'
import { z } from 'zod'
import { permit, requireEditor, verified } from '$lib/server/editor'
import type { Actions, PageServerLoad } from './$types'
export const actions = {
  approve: async ({ locals, request }) => {
    const id = z.uuid().safeParse((await request.formData()).get('session'))
    if (!id.success) return fail(400, { approved: false })
    try {
      await locals.db.$client.begin(async (sql) => {
        const user = await requireEditor(sql, locals)
        const proof = await verified(sql, locals.sid, user)
        if (!proof?.fresh) throw Error()
        await permit(sql, id.data, user, proof.credential)
      })
      return { approved: true }
    } catch {
      return fail(403, { approved: false })
    }
  },
} satisfies Actions

export const load: PageServerLoad = async ({ locals }) => {
  const rows = await locals.db.$client<
    { animal: string; name: string | null; location: string; urgent: boolean; ready: boolean }[]
  >`
 select f.animal,a.name,l.name location,farewell_ready(f.animal) ready,exists(
 select from payment_orders o join mandates m on m.contract=o.id join jobs j on j.operation='stop:'||o.id
 where o.animal=f.animal and m.state<>'cancelled' and (j.failure is not null or j.attempts>=5 or j.due<now()-interval '5 minutes')) urgent
 from farewells f join animals a on f.animal=a.id join locations l on l.id=a."locationId" order by urgent desc,f.recorded desc`
  const [count] = await locals.db.$client<
    { open: number }[]
  >`select count(*)::int as open from questions q join question_messages m on m.id=q.version where q.closed is null and not m.answer`
  const drafts = await locals.db.$client<
    {
      id: string
      name: string | null
      location: string
      personal: boolean
      image: boolean
      story: string
      alt: string
    }[]
  >`select u.id,a.name,l.name location,u.recipient is not null as personal,u.photo is not null as image,
    left(u.content->>'story',320) story,u.content->>'alt' alt
    from supporter_updates u join animals a on a.id=u.animal join locations l on l.id=a."locationId"
    where u.author=${locals.editor} and u.published is null and not a.memorial
    order by u.created desc,u.id limit 5`
  return { drafts: Array.from(drafts), cases: Array.from(rows), open: count.open }
}
