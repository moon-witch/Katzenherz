import { error } from '@sveltejs/kit'
import { z } from 'zod'
import { member } from '$lib/server/payments/giving'
import { reconcile } from '$lib/server/payments/payments'
import type { Actions, PageServerLoad } from './$types'

async function agreement(locals: App.Locals, raw: string) {
  const user = member(locals)
  const id = z.uuid().safeParse(raw).data ?? error(404)
  const [plan] = await locals.db.$client<
    {
      id: string
      name: string | null
      amount: number
      method: string
      deadline: string | null
      expired: boolean
      due: string
      stopKind: string | null
      state: 'active' | 'cancelling' | 'cancelled'
      period: number
      recoverable: boolean
    }[]
  >`
select o.id,a.name,o.method,coalesce(m."nextAmount",o.rappen) as amount,m.failure+interval '168 hours' deadline,now()>=m.failure+interval '168 hours' expired,c.ends as due,m.state,m."stopKind",m.period,(m.failure is not null and not a.memorial and m.state='active') as recoverable
from payment_orders o join mandates m on m.contract=o.id join coverage c on c.contract=m.contract and c.period=m.period join animals a on a.id=o.animal where o.payer=${user} and o.id=${id}`
  return plan ?? error(404)
}
export const load: PageServerLoad = async ({ locals, params }) => ({
  plan: await agreement(locals, params.agreementId),
})
export const actions = {
  default: async ({ locals, params, request }) => {
    const plan = await agreement(locals, params.agreementId)
    const fields = await request.formData()
    if (!plan.recoverable || fields.get('period') !== String(plan.period)) error(409)
    const sql = locals.db.$client
    const pending =
      await sql`select id from local_provider_events where intent=${plan.id} and processed is null order by occurred,id`
    for (const event of pending) await reconcile(sql, event.id)
    return { checked: true }
  },
} satisfies Actions
