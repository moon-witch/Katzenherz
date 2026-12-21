import { env } from '$env/dynamic/private'
import type { PageServerLoad, Actions } from './$types'
import { z } from 'zod'
import { error } from '@sveltejs/kit'
import { reconcile } from '$lib/server/payments'
import { requireEditor } from '$lib/server/editor'
const id = (value: string) => z.uuid().safeParse(value).data ?? error(404)
export const load: PageServerLoad = async ({ locals, params }) => {
  const sql = locals.db.$client
  const [item] = await sql<
    { id: string; method: string; status: string; rappen: number }[]
  >`select id,method,status,rappen from payment_orders where id=${id(params.caseId)}`
  if (!item) error(404)
  const events = await sql<
    {
      reference: string
      result: string | null
      kind: string
      occurred: string
      amount: number
      currency: string
      reason: string | null
      checked: string | null
    }[]
  >`select e.reference,e.result,e.kind,e.occurred,e.amount,e.currency,c.reason,c.checked from local_provider_events e left join payment_cases c on c.event=e.id where e.intent=${item.id} order by occurred`
  return { item, events: Array.from(events) }
}
export const actions = {
  default: async ({ locals, params }) => {
    const sql = locals.db.$client
    const target = id(params.caseId)
    await sql.begin(async (tx) => {
      const actor = await requireEditor(tx, locals)
      await tx`insert into audit(actor,action,target,request) values(${actor},'payment-recheck',${target},${locals.requestId})`
    })
    const events =
      await sql`select id from local_provider_events where intent=${target} and processed is null order by occurred`
    for (const event of events) await reconcile(sql, event.id, env.BETTER_AUTH_SECRET)
    await sql`update payment_cases c set checked=now() from local_provider_events e where e.intent=${target} and e.id=c.event`
    return { count: events.length }
  },
} satisfies Actions
