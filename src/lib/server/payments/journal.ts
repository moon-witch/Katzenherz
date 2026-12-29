import { z } from 'zod'
import { requireSimulator } from './routes'
import type { Sql, TransactionSql } from 'postgres'

// Adapter identity is scoped to the provider and account. A business reference may recur.
async function record(
  account: string,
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
  const { currency = 'CHF', provider, externalId, intent, reference, amount, period, kind } = event
  const [saved] =
    await sql`insert into local_provider_events(id,external_id,reference,intent,method,account,currency,amount,kind,period,occurred)
 values(gen_random_uuid(),${externalId},${reference},${intent},${provider},${account},${currency},${amount},${kind},${period},coalesce(${event.occurred ?? null}::timestamptz,now()))
 on conflict(method,account,external_id) do nothing returning id`
  if (saved) return String(saved.id)
  const [prior] =
    await sql`select id from payment_events where provider=${provider} and account=${account} and external_id=${externalId} and reference=${reference} and intent=${intent} and amount=${amount} and period=${period} and kind=${kind} and currency=${currency} and (${event.occurred ?? null}::timestamptz is null or occurred=${event.occurred ?? null}::timestamptz)`
  if (!prior) throw Error('Conflicting provider event')
  return String(prior.id)
}
export function recordSimulation(sql: Sql | TransactionSql, event: Parameters<typeof record>[2]) {
  requireSimulator()
  return record('kh-local', sql, event)
}
const identifier = z
  .string()
  .min(1)
  .max(256)
  .refine((v) => v.trim() === v)
const evidence = z
  .object({
    agreement: identifier,
    externalId: identifier,
    reference: identifier,
    kind: z.enum(['paid', 'failed', 'refund', 'cancelled', 'revoked']),
    amount: z.number().int().positive().max(2147483647),
    period: z.number().int().nonnegative().max(2147483647),
    currency: z.enum(['CHF', 'EUR']),
    occurred: z.iso.datetime({ offset: true }),
  })
  .strict()
export interface Merchant {
  readonly method: 'PayPal' | 'TWINT'
  readonly account: string
  // Implementations must authenticate the complete envelope and recipient before normalizing.
  verify(envelope: unknown): Promise<unknown>
  cancel(request: {
    agreement: string
    key: string
    kind: 'cancelled' | 'revoked'
  }): Promise<unknown>
}
function identity(adapter: Merchant) {
  if (identifier.parse(adapter.account) === 'kh-local') throw Error('Reserved account')
}
// Called by a trusted order creator once the provider acknowledges the order.
export async function bindOrder(
  sql: Sql | TransactionSql,
  adapter: Merchant,
  intent: string,
  agreement: string,
) {
  identity(adapter)
  const rows = await sql`insert into payment_bindings(intent,method,account,agreement)
 select id,method,${adapter.account},${identifier.parse(agreement)} from payment_orders o
 where id=${intent} and method=${adapter.method} and status='pending'
 and not exists(select from payment_events where intent=o.id)
 on conflict do nothing returning intent`
  if (
    !rows.length &&
    !(
      await sql`select from payment_bindings where intent=${intent} and method=${adapter.method} and account=${adapter.account} and agreement=${agreement}`
    ).length
  )
    throw Error('Order binding conflict')
}
export async function receive(
  sql: Sql,
  adapter: Merchant,
  envelope: unknown,
  expected?: { agreement: string; kind: string; period: number; currency: string; amount: number },
) {
  identity(adapter)
  const data = evidence.parse(await adapter.verify(envelope))
  if (
    expected &&
    (data.agreement !== expected.agreement ||
      data.kind !== expected.kind ||
      data.period !== expected.period ||
      data.amount !== expected.amount ||
      data.currency !== expected.currency)
  )
    throw Error('Unconfirmed cancellation')
  const [binding] =
    await sql`select intent from payment_bindings where method=${adapter.method} and account=${adapter.account} and agreement=${data.agreement}`
  if (!binding) throw Error('Unknown provider agreement')
  return record(adapter.account, sql, {
    ...data,
    provider: adapter.method,
    intent: binding.intent,
    reference: JSON.stringify([adapter.account, data.reference]),
  })
}
