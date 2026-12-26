import { local } from './config'
import postgres from 'postgres'
import { z } from 'zod'
import { reconcile } from '../../src/lib/server/payments/payments'
const db = postgres(local.DATABASE_URL)
try {
  const [intent, action, reference, partial] = process.argv.slice(2)
  const kind = z
    .enum(['paid', 'failed', 'refund', 'dispute', 'cancelled', 'revoked', 'mismatch', 'timeout'])
    .parse(action)
  const [o] =
    await db`select o.*,m.period, m."nextAmount",l.amount as current from payment_orders o left join mandates m on m.contract=o.id left join coverage c on c.contract=o.id and c.period=m.period left join ledger l on l.id=c.entry where o.id=${z.uuid().parse(intent)}`
  if (!o) throw Error('Unknown local order')
  const event = crypto.randomUUID()
  const period = ['refund', 'dispute', 'cancelled', 'revoked'].includes(kind)
    ? (o.period ?? 0)
    : (o.period ?? -1) + 1
  if (partial !== undefined && (kind !== 'refund' || !reference || !o.campaign))
    throw Error('Use refund with a campaign order and explicit reference')
  const amount =
    partial === undefined
      ? ((kind === 'refund' ? o.current : o.nextAmount) ?? o.rappen) + (kind === 'mismatch' ? 1 : 0)
      : z.coerce.number().int().positive().max(2147483647).parse(partial)
  const ref = reference ?? [o.method, o.id, period, kind].join('-')
  await db`insert into local_provider_events(id,reference,intent,method,account,currency,amount,kind,period,occurred) values
 (${event},${ref},${intent},${o.method},'kh-local','CHF',${amount},${['timeout', 'mismatch'].includes(kind) ? 'paid' : kind},${period},now())`
  console.log(
    'Local simulation',
    kind === 'timeout' ? 'awaiting reconciliation' : await reconcile(db, event),
  )
} finally {
  await db.end()
}
