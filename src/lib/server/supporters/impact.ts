import { error } from '@sveltejs/kit'
import type { Sql } from 'postgres'
import { z } from 'zod'

export function period(search: URLSearchParams, today: string) {
  const from = search.get('from'),
    to = search.get('to')
  if (['period', 'from', 'to'].some((k) => search.getAll(k).length > 1)) error(400)
  if (from === null && to === null) {
    if (search.get('period') === 'all') return null
    if (!search.has('period')) return { from: today.slice(0, 8) + '01', to: today }
  }
  const valid = z.iso
    .date()
    .min(10)
    .refine((v) => v >= '0001-01-01')
  if (
    search.has('period') ||
    !from ||
    !to ||
    !valid.safeParse(from).success ||
    !valid.safeParse(to).success ||
    from > to
  )
    error(400)
  return { from, to }
}

type Payment = {
  id: string
  entry: string
  amount: number
  booked: string
  method: string
  name: string | null
  animal: string | null
  gift: boolean
  slug: string | null
}
export async function contributions(
  sql: Sql,
  payer: string,
  range: ReturnType<typeof period> = null,
) {
  // Use the same event day as reconciliation, including for a delayed refund.
  const bounds = range
    ? sql`and e.occurred >= (${range.from}::date::timestamp at time zone 'Europe/Zurich')
 and e.occurred < ((${range.to}::date+1)::timestamp at time zone 'Europe/Zurich')`
    : sql``
  const rows = await sql<
    Payment[]
  >`select o.id,l.id as entry,l.amount,e.occurred booked,o.method,coalesce(a.name,c.title) as name,o.animal,g.contract is not null gift,c.slug
 from payment_orders o join ledger l on l.intent=o.id join local_provider_events e on e.id=l.event
 left join animals a on a.id=o.animal left join campaigns c on c.id=o.campaign left join gifts g on g.contract=o.id
 where o.payer=${payer} and l.accepted and l.currency='CHF' ${bounds}
 order by e.occurred desc,l.id desc`
  const payments = Array.from(rows)
  const settled = payments.reduce((sum, p) => sum + Math.max(0, p.amount), 0)
  const refunds = payments.reduce((sum, p) => sum - Math.min(0, p.amount), 0)
  return { payments, settled, refunds, total: settled - refunds }
}
