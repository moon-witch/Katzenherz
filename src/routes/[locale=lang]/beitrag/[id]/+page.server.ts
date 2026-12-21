import type { PageServerLoad } from './$types'
import { error } from '@sveltejs/kit'
import { z } from 'zod'
type Order = {
  id: string
  animal: string | null
  method: string
  name: string | null
  location: string | null
  slug: string | null
  status: 'pending' | 'paid' | 'failed' | 'refunded' | 'review'
  rappen: number
  due: string | null
  state: string | null
}
export const load: PageServerLoad = async ({ locals, params, cookies }) => {
  const id = z.uuid().safeParse(params.id).data ?? error(404)
  const guest = z.uuid().safeParse(cookies.get('kh-donation-' + id)).data ?? null
  const [order] = await locals.db.$client<
    Order[]
  >`select o.id,o.animal,o.method,coalesce(a.name,c.title) as name,l.name as location,c.slug,o.status,o.rappen,m.due,m.state
 from payment_orders o left join animals a on o.animal=a.id left join locations l on a."locationId"=l.id
 left join campaigns c on c.id=o.campaign left join mandates m on m.contract=o.id
 where o.id=${id} and (o.payer=${locals.member} or (o.payer is null and o.request=${guest}))`
  if (!order) error(404)
  return { order }
}
