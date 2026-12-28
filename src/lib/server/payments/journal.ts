import { requireSimulator } from './routes'
import type { Sql, TransactionSql } from 'postgres'

// Adapter identity is scoped to the provider and account. A business reference may recur.
export async function recordSimulation(
  sql: Sql | TransactionSql,
  event: {
    occurred?: string
    currency?: string
    provider: string
    externalId: string
    intent: string
    reference: string
    amount: number
    period: number
    kind: string
  },
) {
  requireSimulator()
  const { currency = 'CHF', provider, externalId, intent, reference, amount, period, kind } = event
  const [saved] =
    await sql`insert into local_provider_events(id,external_id,reference,intent,method,account,currency,amount,kind,period,occurred)
 values(gen_random_uuid(),${externalId},${reference},${intent},${provider},'kh-local',${currency},${amount},${kind},${period},coalesce(${event.occurred ?? null}::timestamptz,now()))
 on conflict(method,account,external_id) do nothing returning id`
  if (saved) return String(saved.id)
  const [prior] =
    await sql`select id from payment_events where provider=${provider} and account='kh-local' and external_id=${externalId} and reference=${reference} and intent=${intent} and amount=${amount} and period=${period} and kind=${kind} and currency=${currency} and (${event.occurred ?? null}::timestamptz is null or occurred=${event.occurred ?? null}::timestamptz)`
  if (!prior) throw Error('Conflicting simulation event')
  return String(prior.id)
}
