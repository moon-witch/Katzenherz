import type { Sql } from 'postgres'
import { cursor } from '../supporters/impact'
type Order = {
  id: string
  reference: string | null
  currency: string
  method: string
  rappen: number
  result: string
  status: string
}
export async function paymentSearch(sql: Sql, params: URLSearchParams) {
  const query = params.get('q')?.trim() ?? '',
    before = cursor(params)
  // Order creation is immutable. New payment attempts must not move an order across pages.
  const rows = await sql<Order[]>`with orders as (
 select o.* from payment_orders o
 where (${before}::uuid is null or (o.created,o.id)<(select created,id from payment_orders where id=${before}))
 and (position(${query} in o.id::text)>0 or exists(select from payment_events e where e.intent=o.id and position(${query} in e.reference)>0))
 order by o.created desc,o.id desc limit 26)
 select o.id,coalesce(e.currency,o.currency) currency,e.reference,o.method,coalesce(e.amount,o.rappen) rappen,case when e.resolution is not null then 'geklärt' else coalesce(e.reason,e.result,'pending') end as result,o.status
 from orders o left join lateral (
 select e.currency,e.reference,e.result,e.amount,c.reason,c.resolution from payment_events e left join payment_cases c on c.event=e.id where e.intent=o.id
 order by (position(${query} in e.reference)>0) desc,(c.id is not null and c.resolution is null) desc,e.occurred desc,e.id desc limit 1
 ) e on true order by o.created desc,o.id desc`
  return { query, items: rows.slice(0, 25), next: rows.length > 25 ? rows[24].id : null }
}
