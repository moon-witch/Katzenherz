import postgres, { type Sql } from 'postgres'
import { pathToFileURL } from 'node:url'
import { retention } from './retention'
import { z } from 'zod'

// Optional observations are weekly tallies only. No session tracking.
const observations = z
  .object({
    profileSessions: z.number().int().nonnegative(),
    checkoutSessions: z.number().int().nonnegative(),
    medianMinutesFromReceipt: z.number().finite().nonnegative().nullable(),
  })
  .strict()
  .refine((v) => v.checkoutSessions <= v.profileSessions)

export async function pilot(sql: Sql, input?: unknown) {
  const manual = observations.optional().parse(input)
  return sql.begin('isolation level repeatable read read only', async (tx) => {
    await tx`set local statement_timeout='15s'`
    await tx`set local time zone 'Europe/Zurich'`
    const [week] =
      await tx`select (date_trunc('week',now())-interval '7 days')::date::text as start,date_trunc('week',now())::date::text as until`
    const orders =
      await tx`select o.method,case when g.contract is not null then 'gift' when o.animal is not null then 'monthly' when o.campaign is not null then 'campaign' else 'donation' end as purpose,
 count(*)::int started,count(*) filter(where exists(select from ledger l where l.intent=o.id and l.accepted and l.amount>0 and l.period=0))::int confirmed
 from payment_orders o left join gifts g on g.contract=o.id where o.created>=${week.start}::date and o.created<${week.until}::date group by 1,2 order by 1,2`
    const [news] = await tx`with firsts as (
 select distinct on (o.payer) o.payer,o.animal,l.booked
 from ledger l join payment_orders o on o.id=l.intent
 where o.animal is not null and o.payer is not null and l.accepted and l.amount>0 and l.period=0
 and not exists(select from gifts g where g.contract=o.id)
 order by o.payer,l.booked,o.id)
 select count(*)::int eligible,count(*) filter(where exists(
 select from supporter_updates s where s.animal=f.animal and s.published>=f.booked and s.published<f.booked+interval '30 days' and may_read_update(f.payer,s)))::int reached
 from firsts f where f.booked>=${week.start}::date-interval '30 days' and f.booked<${week.until}::date-interval '30 days'`
    const [coverage] =
      await tx`with active as (select distinct a.animal,a.person from account_animals a join animals c on a.animal=c.id where not c.memorial and has_access(a.person,a.animal,null,now()))
 select count(distinct animal)::int sponsored,count(distinct animal) filter(where not exists(select from supporter_updates s where s.animal=a.animal and s.published>=now()-interval '30 days' and may_read_update(a.person,s)))::int missing_for_some from active a`
    const [exceptions] = await tx`select
 (select count(*)::int from direct_donors d join invitation_attempts a on a.donor=d.id and a.version=d.version where d.delivery='sending' and (a.outcome='uncertain' or (a.outcome='pending' and a.started<=now()-interval '2 minutes'))) invitations,
 (select count(*)::int from notices where state in ('failed','uncertain')) mail,
 (select count(*)::int from annual_statements where state in ('failed','uncertain')) statements,
 (select count(*)::int from jobs where done is null and attempts>=5 and due<=now()) jobs,
 (select count(*)::int from payment_cases where resolution is null) payments,
 (select count(*)::int from questions q where closed is null and not coalesce((select answer from question_messages m where m.question=q.id order by sent desc,id desc limit 1),false)) unanswered`
    return { week, orders, news, coverage, exceptions, manual: manual ?? null }
  })
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (!process.env.DATABASE_URL) throw Error('Provide a read-only database connection')
  const sql = postgres(process.env.DATABASE_URL, { max: 1 })
  try {
    const input = process.argv[2] ? JSON.parse(process.argv[2]) : undefined
    console.log(
      JSON.stringify({ pilot: await pilot(sql, input), inventory: await retention(sql) }, null, 2),
    )
  } catch {
    console.error('Pilot report unavailable. Check aggregate inputs and read access privately.')
    process.exitCode = 1
  } finally {
    await sql.end()
  }
}
