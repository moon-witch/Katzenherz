import type { TransactionSql } from 'postgres'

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
  await tx`update mandates m set state='cancelling',"stopKind"='cancel',cancelled=coalesce(cancelled,now()) from payment_orders o
 where m.contract=o.id and o.animal=${animal} and m.state='active'`
  await tx`insert into jobs(operation,kind)
 select 'stop:'||m.contract,'stop' from mandates m join payment_orders o on m.contract=o.id
 where o.animal=${animal} and m.state='cancelling' on conflict do nothing`
  await tx`update gifts g set digest=null,delivery=case when delivery='queued' then 'suppressed' else delivery end
 from payment_orders o where o.id=g.contract and o.animal=${animal}`
  await tx`update notices set state='suppressed' where state='queued' and
 ((purpose='update' and target in (select id from supporter_updates where animal=${animal}))
 or (purpose='answer' and target in (select m.id from question_messages m join questions q on m.question=q.id where q.animal=${animal}))
 or (purpose in ('failure','renewal') and target in (select id from payment_orders where animal=${animal})))`
  await tx`insert into followups(animal,contract,direct_relationship,kind,contact) ${farewellPlan(tx, animal, died)}`
  return true
}

// Shared by preview and final execution. Only the confirmed path writes tasks.
export function farewellPlan(tx: TransactionSql, animal: string, died: string) {
  return tx`select s.animal,null::uuid as contract,s.relationship,'direct' as kind,d.email as contact
 from direct_sponsorships s join direct_donors d on d.id=s.donor where s.animal=${animal} and s.switched is null
 and d.delivery in ('accepted','sent','sending') and s.starts<=(now() at time zone 'Europe/Zurich')::date and (s.ends is null or s.ends>=${died}::date)
 union all
 select o.animal,o.id,null,'sponsor',u.email from payment_orders o join mandates m on m.contract=o.id join users u on u.id=o.payer
 where o.animal=${animal} and (m.state<>'cancelled' or m.due>now())
 union all
 select o.animal,o.id,null,task.kind,task.contact from payment_orders o join gifts g on g.contract=o.id
 join users buyer on buyer.id=o.payer left join users recipient on recipient.id=g.beneficiary
 cross join lateral (values ('balance',null::text),('buyer',buyer.email),('recipient',coalesce(recipient.email,g.email))) task(kind,contact)
 where o.animal=${animal} and o.status='paid' and g.issued is not null and g."endDay">${died}::date
 union all
 select animal,id,null,'pending',null from payment_orders where animal=${animal} and status='pending'
 union all select o.animal,o.id,null,'case:'||c.event,null from payment_cases c join payment_events e on e.id=c.event join payment_orders o on o.id=e.intent where o.animal=${animal}
`
}
