import { enqueue } from '../supporters/notice'
import type { Sql } from 'postgres'

// Claim in the same lock order as cancellation. Competing scans can skip busy
// agreements because every pass includes the whole remaining advance window.
export async function scheduleRenewals(sql: Sql, hours: number) {
  await sql`with eligible as (
    select m.contract,m.due,o.payer,coalesce(m."nextAmount",o.rappen) amount from mandates m
    join payment_orders o on o.id=m.contract
    join animals a on a.id=o.animal
    join users u on u.id=o.payer
    where m.state='active' and m.failure is null and o.status='paid'
      and not a.memorial and u."emailVerified"
      and not exists(select from collection_holds h where h.contract=m.contract)
      and m.due>now() and m.due<=now()+make_interval(hours=>${hours})
      and coalesce((select case when n.state='accepted' then coalesce(n.quoted_amount,coalesce(m."nextAmount",o.rappen))<>coalesce(m."nextAmount",o.rappen) else false end from notices n where n.purpose='renewal'
        and n.target=m.contract and n."renewalDue"=m.due order by n.created desc,n.id desc limit 1),true)
    for update of m skip locked
  ), queued as (
    insert into notices(operation,recipient,purpose,target,"renewalDue",quoted_amount)
    select 'renewal:'||contract||':'||extract(epoch from due)||':'||gen_random_uuid(),payer,'renewal',contract,due,amount
    from eligible on conflict do nothing returning id
  )
  insert into jobs(operation,kind) select 'notice:'||id,'notice' from queued`
}

// The notification operation is stable for the entire unpaid period. Only a
// confirmed handoff starts the two-week clock. Never infer delivery from queuing.
export async function scheduleOverdue(sql: Sql) {
  await sql.begin(async (tx) => {
    const rows = await tx`select m.contract,m.period,m.due,m.failure,o.payer from mandates m
 join payment_orders o on o.id=m.contract join animals a on a.id=o.animal
 where m.state='active' and not a.memorial and m.due<=now()
 and not exists(select from collection_holds h where h.contract=m.contract)
 and not exists(select from payment_events e where e.intent=m.contract and e.processed is null)
 and (m.failure is null or not exists(select from overdue_notices d where d.contract=m.contract)
 or exists(select from overdue_notices d where d.contract=m.contract and d.cancel_at<=now()))
 order by m.due,m.contract limit 100 for update of m skip locked`
    for (const row of rows) {
      const id = row.contract
      // Re-read after the mandate lock to observe any payment or review that won the race.
      if (
        (await tx`select from collection_holds where contract=${id}`).length ||
        (await tx`select from payment_events where intent=${id} and processed is null`).length
      )
        continue
      if (!row.failure) await tx`update mandates set failure=due where contract=${id}`
      const [notice] =
        await tx`select cancel_at<=now() expired from overdue_notices where contract=${id}`
      if (!notice)
        await enqueue(tx, row.payer, 'failure', id, 'failure:' + id + ':' + (row.period + 1))
      else if (notice.expired) {
        await tx`update mandates set state='cancelling',"stopKind"='cancel',cancelled=now() where contract=${id}`
        await tx`delete from sponsor_names where pending=${id}`
        await tx`update notices set state='suppressed' where target=${id} and purpose='renewal' and state='queued'`
        await tx`insert into jobs(operation,kind) values(${'stop:' + id},'stop') on conflict(operation) do nothing`
      }
    }
  })
}
