import type { PageServerLoad } from './$types'
import { error } from '@sveltejs/kit'
import { z } from 'zod'
type Order = {
  id: string
  animal: string | null
  currency: string
  method: string
  name: string | null
  location: string | null
  slug: string | null
  status: 'pending' | 'paid' | 'failed' | 'refunded' | 'review'
  gift: boolean
  rappen: number
  upcoming: number | null
  due: string | null
  stopKind: string | null
  state: 'active' | 'cancelling' | 'cancelled' | null
}
export const load: PageServerLoad = async ({ locals, params, cookies }) => {
  const id = z.uuid().safeParse(params.id).data ?? error(404)
  const guest = z.uuid().safeParse(cookies.get('kh-donation-' + id)).data ?? null
  const [order] = await locals.db.$client<
    Order[]
  >`select o.id,o.currency,o.animal,o.method,coalesce(a.name,r.content->'translations'->${locals.locale}::text->>'title',r.content->>'title',c.title) as name,l.name as location,c.slug,o.status,exists(select from gifts where contract=o.id) gift,coalesce(lastpaid.amount,o.rappen) rappen,case when m.state='active' then m."nextAmount" end upcoming,case when m.state='active' then m.due else paid.ends end due,m.state,m."stopKind"
 from payment_orders o left join animals a on o.animal=a.id left join locations l on a."locationId"=l.id
 left join campaigns c on c.id=o.campaign left join campaign_revisions r on r.version=o."campaignVersion" left join mandates m on m.contract=o.id left join coverage paid on paid.contract=m.contract and paid.period=m.period left join ledger lastpaid on lastpaid.id=paid.entry
 where o.id=${id} and (o.payer=${locals.member} or (o.payer is null and o.request=${guest}))`
  if (!order) error(404)
  return { order }
}
