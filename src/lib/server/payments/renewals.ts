import type { Sql } from 'postgres'

// Claim in the same lock order as cancellation. Competing scans can skip busy
// agreements because every pass includes the whole remaining advance window.
export async function scheduleRenewals(sql: Sql, hours: number) {
  await sql`with eligible as (
    select m.contract,m.due,o.payer from mandates m
    join payment_orders o on o.id=m.contract
    join animals a on a.id=o.animal
    join users u on u.id=o.payer
    where m.state='active' and m.failure is null and o.status='paid'
      and not a.memorial and u."emailVerified"
      and m.due>now() and m.due<=now()+make_interval(hours=>${hours})
      and not exists(select from notices n where n.purpose='renewal'
        and n.target=m.contract and n."renewalDue"=m.due)
    for update of m skip locked
  ), queued as (
    insert into notices(operation,recipient,purpose,target,"renewalDue")
    select 'renewal:'||contract||':'||extract(epoch from due),payer,'renewal',contract,due
    from eligible on conflict do nothing returning id
  )
  insert into jobs(operation,kind) select 'notice:'||id,'notice' from queued`
}
