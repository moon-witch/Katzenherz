import { error } from '@sveltejs/kit'
import type { Sql } from 'postgres'
import type { Locale } from '../../i18n'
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

export type CurrencyTotal = {
  currency: string
  settled: number
  refunds: number
  total: number
}

type Payment = {
  id: string
  entry: string
  amount: number
  currency: string
  booked: string
  method: string
  name: string | null
  location: string | null
  animal: string | null
  gift: boolean
  slug: string | null
}
export function cursor(search: URLSearchParams, key = 'before') {
  if (!search.has(key)) return null
  if (search.getAll(key).length !== 1) error(400)
  return z.uuid().safeParse(search.get(key)).data ?? error(400)
}
export async function contributions(
  sql: Sql,
  payer: string,
  range: ReturnType<typeof period> = null,
  before: string | null = null,
  once = false,
  locale: Locale = 'de',
  includeTransfers = false,
) {
  // Use the same event day as reconciliation, including for a delayed refund.
  const bounds = range
    ? sql`and e.occurred >= (${range.from}::date::timestamp at time zone 'Europe/Zurich')
 and e.occurred < ((${range.to}::date+1)::timestamp at time zone 'Europe/Zurich')`
    : sql``
  // Bank evidence records a Zurich calendar day, without a time of day.
  const transfers = includeTransfers
    ? sql`union all
    select t.id,t.id,t.amount,'CHF',t.amount,t.paid::timestamp at time zone 'Europe/Zurich','transfer',null,null,null,t.purpose
    from current_transfers t join direct_donors d on d.id=t.donor
    where d.member=${payer} and t.amount>0 ${range ? sql`and t.paid between ${range.from}::date and ${range.to}::date` : sql``}`
    : sql``
  const rows = await sql<
    (Payment & { settled: string; refunds: string; amounts: CurrencyTotal[] })[]
  >`
 with entries as (
 select o.id,l.id entry,l.amount,l.currency,l."reportingChf",e.occurred booked,o.method::text method,o.animal,o.campaign,o."campaignVersion",null::text purpose
 from payment_orders o join ledger l on l.intent=o.id join payment_events e on e.id=l.event
 where o.payer=${payer} and l.accepted and l.currency=o.currency ${bounds} ${once ? sql`and o.animal is null` : sql``}
 ${transfers}
 ), native as (
 select currency, sum(greatest(amount,0)) settled, -sum(least(amount,0)) refunds, sum(amount) total
 from entries group by currency
 ), totals as (
 select coalesce((select json_agg(native order by currency) from native),'[]') amounts, coalesce(sum(greatest("reportingChf",0)),0)::text settled,(-coalesce(sum(least("reportingChf",0)),0))::text refunds from entries
 ), page as (
 select * from entries where ${before}::uuid is null or (booked,entry)<(select booked,entry from entries where entry=${before})
 order by booked desc,entry desc limit 26)
 select t.*,p.id,p.entry,p.currency,p.amount,p.booked,p.method,place.name location,coalesce(p.purpose,a.name,cr.content->'translations'->${locale}::text->>'title',cr.content->>'title',c.title) name,p.animal,g.contract is not null gift,c.slug
 from totals t left join page p on true left join animals a on a.id=p.animal left join locations place on place.id=a."locationId" left join campaigns c on c.id=p.campaign left join campaign_revisions cr on cr.version=p."campaignVersion" left join gifts g on g.contract=p.id
 order by p.booked desc,p.entry desc`
  const payments: Payment[] = rows
    .filter((r) => r.entry)
    .slice(0, 25)
    .map(({ id, entry, currency, amount, booked, method, name, location, animal, gift, slug }) => ({
      id,
      entry,
      currency,
      amount,
      booked,
      method,
      name,
      location,
      animal,
      gift,
      slug,
    }))
  const settled = Number(rows[0].settled),
    refunds = Number(rows[0].refunds)
  return {
    payments,
    amounts: rows[0].amounts,
    settled,
    refunds,
    total: settled - refunds,
    next: rows.length > 25 ? payments[24].entry : null,
  }
}
