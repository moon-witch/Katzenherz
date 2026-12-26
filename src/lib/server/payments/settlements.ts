import type { Sql } from 'postgres'
import { reconcile } from './payments'

export async function scheduleChecks(sql: Sql) {
  await sql`insert into jobs(operation,kind) values
 ('sync:'||floor(extract(epoch from now())/300),'sync'),
 ('settle:'||(now() at time zone 'Europe/Zurich')::date,'settle')
 on conflict(operation) do nothing`
}

export async function syncJournal(sql: Sql, secret?: string, contract?: string) {
  const pending =
    await sql`select id from payment_events where processed is null and (${contract ?? null}::uuid is null or intent=${contract ?? null}) order by occurred,id`
  for (const row of pending) await reconcile(sql, row.id, secret)
  return pending.length
}

// Use provider occurrence dates even when the booking arrives after midnight.
// Rebuild previous days too, so a delayed callback corrects the report without changing history.
export async function report(sql: Sql, secret?: string) {
  await syncJournal(sql, secret)
  await sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(20261221)`
    await tx`with evidence as (
 select (e.occurred at time zone 'Europe/Zurich')::date as day,e.reference,e.intent,
 case when e.recognized_account and e.currency='CHF' and e.result is distinct from 'duplicate'
 then case e.kind when 'paid' then e.amount when 'refund' then -e.amount else 0 end else 0 end as expected,
 coalesce(l.amount,0) booked,c.reason
 from payment_events e left join ledger l on l.event=e.id and l.accepted
 left join payment_cases c on c.event=e.id
 ), days as (
 select day from evidence union select (now() at time zone 'Europe/Zurich')::date-1
 )
 insert into settlement_reports(day,checked,provider,booked,issues)
 select day,now(),coalesce(sum(expected),0)::text,coalesce(sum(booked),0)::text,
 coalesce(jsonb_agg(jsonb_build_object('reference',reference,'intent',intent,'reason',coalesce(reason,'difference'),'amount',expected-booked) order by reference)
 filter(where reason is not null or expected<>booked),'[]'::jsonb)
 from days left join evidence using(day) group by day
 on conflict(day) do update set checked=excluded.checked,provider=excluded.provider,booked=excluded.booked,issues=excluded.issues`
  })
}
