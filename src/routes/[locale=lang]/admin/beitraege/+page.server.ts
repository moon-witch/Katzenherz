import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals, url }) => {
  const query = url.searchParams.get('q')?.trim() ?? ''
  const rows = await locals.db.$client<
    {
      id: string
      reference: string | null
      method: string
      rappen: number
      result: string
      status: string
    }[]
  >`
 select o.id,e.reference,o.method,o.rappen,coalesce(c.reason,e.result,'pending') as result,o.status
 from payment_orders o left join local_provider_events e on e.intent=o.id left join payment_cases c on c.event=e.id
 where position(${query} in o.id::text)>0 or position(${query} in e.reference)>0 order by o.created desc,e.occurred desc limit 100`
  const unmatched = await locals.db.$client<
    { intent: string; reason: string }[]
  >`select e.intent,c.reason from payment_cases c join local_provider_events e on c.event=e.id where c.reason='unmatched'`
  return { query, items: Array.from(rows), unmatched: Array.from(unmatched) }
}
