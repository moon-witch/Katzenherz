import type { Sql, TransactionSql } from 'postgres'
import { reconcile } from './payments'

// Caller revalidates the editor in this same transaction. The animal is locked
// before any contract, as it is in provider reconciliation.
export async function stop(
  tx: TransactionSql,
  animal: string,
  actor: string,
  died: string,
  request: string,
) {
  const [cat] = await tx`update animals set memorial=true,available=false,listed=false
where id=${animal} and not memorial and ${died}::date<=(now() at time zone 'Europe/Zurich')::date
and (birth is null or birth<=${died}::date) returning id`
  if (!cat) return false
  await tx`insert into farewells(animal,actor,died) values(${animal},${actor},${died})`
  await tx`insert into audit(actor,action,target,request) values(${actor},'private-stop',${animal},${request})`
  await tx`update mandates m set state='cancelling',cancelled=coalesce(cancelled,now()) from payment_orders o
 where m.contract=o.id and o.animal=${animal} and m.state='active'`
  await tx`insert into jobs(operation,kind)
 select 'stop:'||m.contract,'stop' from mandates m join payment_orders o on m.contract=o.id
 where o.animal=${animal} and m.state='cancelling' on conflict do nothing`
  await tx`update gifts g set digest=null,delivery=case when delivery='queued' then 'suppressed' else delivery end
 from payment_orders o where o.id=g.contract and o.animal=${animal}`
  await tx`update notices set state='suppressed' where state='queued' and
 ((purpose='update' and target in (select id from supporter_updates where animal=${animal}))
 or (purpose='answer' and target in (select m.id from question_messages m join questions q on m.question=q.id where q.animal=${animal}))
 or (purpose='failure' and target in (select id from payment_orders where animal=${animal})))`
  await tx`insert into followups(animal,contract,kind,contact)
 select o.animal,o.id,'sponsor',u.email from payment_orders o join mandates m on m.contract=o.id join users u on u.id=o.payer
 where o.animal=${animal} and (m.state<>'cancelled' or m.due>now())`
  await tx`insert into followups(animal,contract,kind,contact)
 select o.animal,o.id,task.kind,task.contact from payment_orders o join gifts g on g.contract=o.id
 join users buyer on buyer.id=o.payer left join users recipient on recipient.id=g.beneficiary
 cross join lateral (values ('balance',null::text),('buyer',buyer.email),('recipient',coalesce(recipient.email,g.email))) task(kind,contact)
 where o.animal=${animal} and o.status='paid' and g.issued is not null and g."endDay">${died}::date`
  await tx`insert into followups(animal,contract,kind)
 select animal,id,'pending' from payment_orders where animal=${animal} and status='pending'
 union all select o.animal,o.id,'case:'||c.event from payment_cases c join local_provider_events e on e.id=c.event join payment_orders o on o.id=e.intent where o.animal=${animal}`
  return true
}

// Local adapter only. A durable provider event survives a crash before reconciliation.
export async function requestCancellation(sql: Sql, operation: string, outage?: string) {
  const contract = operation.slice('stop:'.length)
  const event = await sql.begin(async (tx) => {
    const [m] =
      await tx`select o.method,o.rappen,m.period from mandates m join payment_orders o on o.id=m.contract
 join farewells f on f.animal=o.animal where m.contract=${contract} and m.state='cancelling' for update of m`
    if (!m) return
    const [prior] =
      await tx`select id from local_provider_events where intent=${contract} and reference=${operation} and kind='cancelled' and account='kh-local' and method=${m.method} and currency='CHF'`
    if (prior) return prior.id
    if (outage === m.method) throw Error('Local cancellation service unavailable')
    const id = crypto.randomUUID()
    await tx`insert into local_provider_events(id,reference,intent,method,account,currency,amount,kind,period,occurred) values
 (${id},${operation},${contract},${m.method},'kh-local','CHF',${m.rappen},'cancelled',${m.period},now())`
    return id
  })
  if (event) await reconcile(sql, event)
}
