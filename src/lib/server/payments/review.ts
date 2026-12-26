import type { TransactionSql } from 'postgres'

// The caller verifies the editor in this transaction. Never manufacture a paid entry.
export async function resolveCase(
  tx: TransactionSql,
  actor: string,
  contract: string,
  request: string,
  fields: FormData,
) {
  const reason = String(fields.get('reason') ?? '').trim()
  if (reason.length < 5 || reason.length > 500 || fields.get('verified') !== 'yes') return false
  await tx`select from animals a join payment_orders o on o.animal=a.id where o.id=${contract} for update of a`
  await tx`select from payment_orders where id=${contract} for update`
  await tx`select from mandates where contract=${contract} for update`
  const [item] =
    await tx`select * from payment_summary where id=${contract} and not exists(select from payment_events where intent=${contract} and processed is null)`
  if (!item || item.evidence !== fields.get('evidence') || (!item.releasable && !item.unresolved))
    return false
  const outcome = item.releasable ? 'release' : item.paused ? 'resume' : 'reviewed'
  if (fields.get('resolve') !== outcome) return false
  const [record] =
    await tx`insert into payment_resolutions(contract,actor,reason,outcome,evidence) values(${contract},${actor},${reason},${outcome},${item.evidence}) on conflict do nothing returning id`
  if (!record) return false
  await tx`update payment_cases c set resolution=${record.id},checked=now() from payment_events e where e.id=c.event and e.intent=${contract} and c.resolution is null`
  if (item.releasable) {
    await tx`update payment_orders set status='failed' where id=${contract}`
    await tx`delete from sponsor_names where pending=${contract}`
  }
  await tx`insert into audit(actor,action,target,request)values(${actor},${'payment-' + outcome},${contract},${request})`
  return true
}
