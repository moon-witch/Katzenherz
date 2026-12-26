import { env } from '$env/dynamic/private'
import { report } from '$lib/server/payments/settlements'
import { requireEditor } from '$lib/server/auth/editor'
import type { Actions } from './$types'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals, url }) => {
  // Match reconciliation's Zurich provider dates and accepted, signed ledger amounts.
  const trend = await locals.db.$client<
    { day: string; paid: number; refunded: number; count: number; paypal: number; twint: number }[]
  >`
    with dates as (select (now() at time zone 'Europe/Zurich')::date as today),
    bookings as (
      select (e.occurred at time zone 'Europe/Zurich')::date as day,l.amount,o.method
      from ledger l join payment_events e on e.id=l.event
      join payment_orders o on o.id=l.intent cross join dates
      where l.accepted and l.currency='CHF' and e.occurred >= ((today-89)::timestamp at time zone 'Europe/Zurich')
    )
    select (today-i)::text as day,coalesce(sum(amount) filter(where amount>0),0)::float8 paid,
      coalesce(-sum(amount) filter(where amount<0),0)::float8 refunded,
      count(amount)::int count,coalesce(sum(amount) filter(where method='PayPal'),0)::float8 paypal,
      coalesce(sum(amount) filter(where method='TWINT'),0)::float8 twint
    from dates cross join generate_series(0,89) i left join bookings on day=today-i
    group by today,i order by i desc`
  const stops = await locals.db.$client<
    { id: string; method: string; stopKind: string; attempts: number; failed: boolean }[]
  >`select m.contract id,o.method,m."stopKind",j.attempts,(j.failure is not null or j.attempts>=5) failed from mandates m join payment_orders o on o.id=m.contract join jobs j on j.operation='stop:'||m.contract where m.state='cancelling' order by j.due`
  const gifts = await locals.db.$client<
    { id: string; delivery: string; expires: string }[]
  >`select o.id,g.delivery,(g."endDay"-1)::text expires from gifts g join payment_orders o on o.id=g.contract where g.issued is not null and g.claimed is null and o.status='paid' order by g."endDay"`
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
 select o.id,e.reference,o.method,coalesce(e.amount,o.rappen) rappen,case when c.resolution is not null then 'geklärt' else coalesce(c.reason,e.result,'pending') end as result,o.status
 from payment_orders o left join payment_events e on e.intent=o.id left join payment_cases c on c.event=e.id
 where position(${query} in o.id::text)>0 or position(${query} in e.reference)>0 order by (c.id is not null and c.resolution is null) desc,coalesce(e.occurred,o.created) desc,o.id limit 100`
  const unmatched = await locals.db.$client<
    { intent: string; reason: string }[]
  >`select e.intent,c.reason from payment_cases c join payment_events e on c.event=e.id where c.reason='unmatched'`
  const reports = await locals.db.$client<
    {
      day: string
      checked: string
      provider: string
      booked: string
      issues: { reference: string; reason: string; amount: number }[]
      open: boolean
    }[]
  >`select day::text,checked,provider,booked,issues, day=(now() at time zone 'Europe/Zurich')::date as open from settlement_reports order by day desc`
  const [sync] = await locals.db.$client<
    { last: string | null; next: string; failed: number }[]
  >`select max(done) as last,coalesce(min(due) filter(where done is null and attempts<5),to_timestamp((floor(extract(epoch from now())/300)+1)*300)) as next,count(*) filter(where attempts>=5 and done is null)::int as failed from jobs where kind in ('sync','settle')`
  return {
    trend: Array.from(trend),
    stops: Array.from(stops),
    gifts: Array.from(gifts),
    reports: Array.from(reports),
    sync,
    query,
    items: Array.from(rows),
    unmatched: Array.from(unmatched),
  }
}

export const actions = {
  default: async ({ locals }) => {
    const sql = locals.db.$client
    await sql.begin(async (tx) => {
      const actor = await requireEditor(tx, locals)
      await tx`insert into audit(actor,action,target,request) values(${actor},'settlement-review',${actor},${locals.requestId})`
    })
    await report(sql, env.BETTER_AUTH_SECRET)
    return { checked: true }
  },
} satisfies Actions
