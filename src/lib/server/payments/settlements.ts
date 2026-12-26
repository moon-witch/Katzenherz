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
// Dirty days and report writes commit together. New marks remain for the next run.
export async function report(sql: Sql, secret?: string, force = false) {
  await syncJournal(sql, secret)
  await sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(20261221)`
    const [verification] =
      await tx`select ${force} or not exists(select from settlement_verification where checked>now()-interval '7 days') as full_scan`
    const full = verification.full_scan
    await tx`with changes as (delete from settlement_changes returning day), days as (
    select day from changes union select (now() at time zone 'Europe/Zurich')::date-1
    ${full ? tx`union select day from settlement_reports union select (occurred at time zone 'Europe/Zurich')::date from payment_events` : tx``}
    ), evidence as (
 select (e.occurred at time zone 'Europe/Zurich')::date as day,e.currency,e.reference,e.intent,
 case when e.recognized_account and e.currency in ('CHF','EUR') and e.result is distinct from 'duplicate'
 then case e.kind when 'paid' then e.amount when 'refund' then -e.amount else 0 end else 0 end as expected,
 coalesce(l.amount,0) booked,c.reason
 from days d join payment_events e on (e.occurred at time zone 'Europe/Zurich')::date=d.day left join ledger l on l.event=e.id and l.accepted
 left join payment_cases c on c.event=e.id
 )
 insert into settlement_reports(day,checked,provider,booked,"eurProvider","eurBooked",issues)
 select day,now(),coalesce(sum(expected) filter(where currency='CHF'),0)::text,coalesce(sum(booked) filter(where currency='CHF'),0)::text,coalesce(sum(expected) filter(where currency='EUR'),0)::text,coalesce(sum(booked) filter(where currency='EUR'),0)::text,
 coalesce(jsonb_agg(jsonb_build_object('currency',currency,'reference',reference,'intent',intent,'reason',coalesce(reason,'difference'),'amount',expected-booked) order by reference,intent,expected,booked,reason)
 filter(where reason is not null or expected<>booked),'[]'::jsonb)
 from days left join evidence using(day) group by day
 on conflict(day) do update set checked=excluded.checked,provider=excluded.provider,booked=excluded.booked,"eurProvider"=excluded."eurProvider","eurBooked"=excluded."eurBooked",issues=excluded.issues`
    if (full)
      await tx`insert into settlement_verification values(true,now()) on conflict(singleton) do update set checked=excluded.checked`
  })
}

export async function reconciliationHealth(sql: Sql) {
  const [row] = await sql<
    {
      pending: number
      oldest: string | null
      dirty: number
      verified: string | null
      differences: number
    }[]
  >`
 select count(*)::int pending,min(received) oldest,
 (select count(distinct day)::int from settlement_changes) dirty,
 (select max(checked) from settlement_verification) verified,
 (select count(*)::int from settlement_reports where provider<>booked or "eurProvider"<>"eurBooked") differences
 from payment_events where processed is null`
  return row
}
