import { requireRoute, requireSimulator, providers } from './routes'
import { recordSimulation, receive, type Merchant } from './journal'
import { enqueue } from '../supporters/notice'
import { giftPrice } from '../../donations/gifts'
import { recognition, validName } from '../../contribution'
import { credit } from './sponsorship'
import { giftInput, issue } from './gifts'
import { z } from 'zod'
import type { Sql, TransactionSql } from 'postgres'
import { monthly } from './quote'

const request = z
  .object({
    key: z.uuid(),
    receiptEmail: z.string().trim().max(254).pipe(z.email()).optional(),
    currency: z.enum(['CHF', 'EUR']).default('CHF'),
    method: z.enum(providers),
    locale: z.enum(['de', 'de-CH', 'en', 'el']),
    animal: z.uuid().nullable(),
    campaign: z.uuid().nullable(),
    campaignVersion: z.uuid().nullable().optional(),
    rappen: z.number().int().positive().max(2147483647),
    consent: z.literal(true),
    transfer: z.boolean().optional(),
    gift: giftInput.optional(),
    display: z.string().trim().refine(validName).optional(),
  })
  .strict()
export class PaymentConflict extends Error {}
type Target = { animal: string | null; campaign: string | null; campaignVersion?: string | null }
async function available(tx: TransactionSql, target: Target, renewal = false) {
  if (target.animal) {
    const [cat] = await tx`select from animals a where id=${target.animal} and not memorial
 and (${renewal} or (listed and available and exists(select from profiles where "animalId"=a.id and current and "publishedAt" is not null))) for update`
    return !!cat
  }
  if (target.campaign) {
    // A competing publication or closure can hold this lock past the deadline.
    await tx`select from campaigns where id=${target.campaign} for update`
    const [campaign] = await tx`select from campaigns where id=${target.campaign}
      and revision is not distinct from ${target.campaignVersion ?? null}::uuid and released is not null and open and closes>clock_timestamp()`
    return !!campaign
  }
  return true
}
export async function checkout(db: Sql, payer: string | null, input: unknown) {
  const v = request.parse(input)
  if (
    v.gift &&
    (!v.animal || v.rappen !== giftPrice(v.gift.months) || !['PayPal', 'TWINT'].includes(v.method))
  )
    throw new PaymentConflict()
  if (payer ? v.receiptEmail !== undefined : !v.receiptEmail) throw new PaymentConflict()
  if (v.display && (!v.animal || v.gift || v.rappen < recognition)) throw new PaymentConflict()
  if (v.animal) {
    if (!payer || v.campaign) throw new PaymentConflict()
    if (!v.gift) monthly.parse({ method: v.method, rappen: v.rappen })
  }
  return db.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(hashtextextended(${v.key},1))`
    const [prior] =
      await tx`select o.*, exists(select from gifts where contract=o.id) as gift from payment_orders o where request=${v.key}`
    if (prior) {
      if (
        prior.gift !== Boolean(v.gift) ||
        prior.payer !== payer ||
        prior.receiptEmail !== (v.receiptEmail ?? null) ||
        prior.animal !== v.animal ||
        prior.campaign !== v.campaign ||
        prior.campaignVersion !== (v.campaignVersion ?? null) ||
        prior.currency !== v.currency ||
        prior.method !== v.method ||
        prior.rappen !== v.rappen
      )
        throw new PaymentConflict()
      if (v.gift) {
        const g = v.gift
        const [same] =
          await tx`select from gifts where contract=${prior.id} and "startDay"=${g.start} and design=${g.design} and sender=${g.sender} and recipient=${g.recipient} and message=${g.message} and email is not distinct from ${g.email}`
        if (!same) throw new PaymentConflict()
      }
      if (!v.gift && prior.animal && prior.payer) {
        // A replay can withdraw its own consent but must never recreate a withdrawn name.
        await tx`select from animals where id=${prior.animal} for update`
        const [name] =
          await tx`select display,checkout_origin from sponsor_names where person=${prior.payer} and animal=${prior.animal} for update`
        if (!v.display && name?.checkout_origin === prior.id)
          await tx`delete from sponsor_names where checkout_origin=${prior.id}`
        if (v.display && name?.display !== v.display) throw new PaymentConflict()
      }
      return String(prior.id)
    }
    requireRoute(v)
    if (!(await available(tx, v))) throw new PaymentConflict()
    // The animal lock serializes checkout with acceptance and settlement.
    const [direct] =
      v.animal && !v.gift
        ? await tx`select s.donor,
      direct_access(d.member,s.animal,null,now()) as active
      from direct_sponsorships s join direct_donors d on s.donor=d.id
      where d.member=${payer} and s.animal=${v.animal} for update of s`
        : []
    if (Boolean(direct?.active) !== Boolean(v.transfer)) throw new PaymentConflict()
    if (
      v.animal &&
      !v.gift &&
      (await tx`select from open_sponsorships where payer=${payer} and animal=${v.animal}`).length
    )
      throw new PaymentConflict()
    const [intent] =
      await tx`insert into payment_orders(request,payer,"receiptEmail",animal,campaign,"campaignVersion",method,rappen,locale,currency)
 values(${v.key},${payer},${v.receiptEmail ?? null},${v.animal},${v.campaign},${v.campaignVersion ?? null},${v.method},${v.rappen},${v.locale},${v.currency}) returning id`
    if (v.display && payer && v.animal)
      await credit(tx, payer, v.animal, v.display, intent.id, true)
    if (direct?.active)
      await tx`update direct_sponsorships set online=${intent.id} where donor=${direct.donor} and animal=${v.animal}`
    if (v.gift) {
      const g = v.gift
      const [gift] =
        await tx`insert into gifts(contract,"startDay","endDay",months,design,sender,recipient,message,email)
    select ${intent.id},${g.start}::date,(${g.start}::date+make_interval(months=>${g.months}))::date,${g.months},${g.design},${g.sender},${g.recipient},${g.message},${g.email}
    where ${g.start}::date>=(now() at time zone 'Europe/Zurich')::date returning contract`
      if (!gift) throw new PaymentConflict()
    }
    return String(intent.id)
  })
}

export async function cancel(
  db: Sql,
  payer: string,
  contract: string,
  kind: 'cancel' | 'revoke' = 'cancel',
  request: string = crypto.randomUUID(),
) {
  await db.begin(async (tx) => {
    const [m] =
      await tx`select m.state,m."stopKind" from mandates m join payment_orders o on o.id=m.contract
 where m.contract=${contract} and o.payer=${payer} for update of m`
    if (!m) throw new PaymentConflict()
    if (m.state !== 'active') {
      if (m.stopKind === kind) return
      throw new PaymentConflict()
    }
    await tx`delete from sponsor_names where pending=${contract}`
    await tx`update mandates set state='cancelling',cancelled=now(),"stopKind"=${kind} where contract=${contract}`
    await tx`insert into jobs(operation,kind) values(${'stop:' + contract},'stop') on conflict(operation) do nothing`
    await tx`update notices set state='suppressed' where target=${contract} and purpose in ('failure','renewal') and state='queued'`
    await tx`insert into audit(actor,action,target,request)values(${payer},${'mandate-' + kind},${contract},${request})`
  })
}

// Remote calls run outside locks. Retries reuse the same provider idempotency key.
export async function requestCancellation(
  sql: Sql,
  operation: string,
  outage?: string,
  merchants: readonly Merchant[] = [],
) {
  if (!/^stop:[a-f0-9-]{36}$/.test(operation)) throw Error('Invalid operation')
  const contract = operation.slice('stop:'.length)
  const [m] =
    await sql`select o.currency,o.method,coalesce(m."nextAmount",o.rappen) rappen,m.period,m."stopKind",b.account,b.agreement from mandates m join payment_orders o on o.id=m.contract left join payment_bindings b on b.intent=o.id
 where m.contract=${contract} and m.state='cancelling'`
  if (!m) return
  const kind = m.stopKind === 'revoke' ? 'revoked' : 'cancelled'
  if (!m.account) requireSimulator()
  const [prior] =
    await sql`select id from payment_events where intent=${contract} and period=${m.period} and kind=${kind} and recognized_account and method=${m.method} and currency=${m.currency} and processed is null`
  if (prior) return void (await reconcile(sql, prior.id))
  const terms = { currency: m.currency, amount: m.rappen, period: m.period, kind }
  if (m.account) {
    const adapter = merchants.find((a) => a.method === m.method && a.account === m.account)
    if (!adapter) throw Error('Merchant unavailable')
    const response = await adapter.cancel({ agreement: m.agreement, key: operation, kind })
    await reconcile(
      sql,
      await receive(sql, adapter, response, { ...terms, agreement: m.agreement }),
    )
    return
  }
  if (outage === m.method) throw Error('Local cancellation service unavailable')
  await reconcile(
    sql,
    await recordSimulation(sql, {
      ...terms,
      provider: m.method,
      externalId: operation,
      intent: contract,
      reference: operation,
    }),
  )
}

export async function reconcile(db: Sql, event: string, secret?: string) {
  return db.begin(async (tx) => {
    const [e] = await tx`select * from payment_events where id=${event} for update`
    if (!e) throw new PaymentConflict()
    if (e.processed) return String(e.result)
    if (e.account === 'kh-local' || !e.recognized_account) requireSimulator()
    async function finish(result: string, review = false) {
      if (review) {
        await tx`insert into payment_cases(event,reason) values(${event},${result})`
        await tx`insert into followups(animal,contract,kind) select f.animal,o.id,${'case:' + event} from payment_orders o join farewells f on f.animal=o.animal where o.id=${e.intent}`
      }
      await tx`update payment_events set processed=now(),result=${result} where id=${event}`
      return result
    }
    await tx`select from animals a join payment_orders o on o.animal=a.id where o.id=${e.intent} for update of a`
    const [o] = await tx`select * from payment_orders where id=${e.intent} for update`
    if (!o) return finish('unmatched', true)
    // A refund or cancellation can arrive before an earlier charge has a published rate.
    // Retry in provider order so later events cannot invalidate the pending settlement.
    if (
      o.currency === 'EUR' &&
      (
        await tx`select from payment_events where intent=${o.id} and processed is null and kind='paid' and occurred<${e.occurred} and recognized_account and method=${o.method} and currency=${o.currency} limit 1`
      ).length
    )
      return 'awaiting-prior-payment'
    const [m] = await tx`select * from mandates where contract=${o.id} for update`
    const matches = e.recognized_account && e.currency === o.currency && e.method === o.method
    const gift = !!o.animal && (await tx`select from gifts where contract=${o.id}`).length > 0
    const [terms] =
      m && e.period > 0
        ? await tx`select amount from contribution_terms where contract=${o.id} and effective_period<=${e.period} order by effective_period desc,version desc limit 1`
        : []
    const expected = terms?.amount ?? o.rappen
    if (matches && ['paid', 'failed', 'refund', 'cancelled', 'revoked'].includes(e.kind)) {
      const conflict =
        await tx`select from payment_events where intent=${o.id} and period=${e.period} and occurred=${e.occurred} and id<>${event} and recognized_account and method=${o.method} and currency=${o.currency} and (processed is null or result='ambiguous') and kind<>${e.kind} and (kind='paid' or ${e.kind}='paid')`
      if (conflict.length) {
        if (o.status === 'pending')
          await tx`update payment_orders set status='review' where id=${o.id}`
        return finish('ambiguous', true)
      }
    }
    if (e.kind === 'cancelled' || e.kind === 'revoked') {
      if (!matches || !o.animal || gift) return finish('unexpected-cancellation', true)
      // A stop can arrive before the first payment callback.
      if (!m) {
        if (o.status === 'pending')
          await tx`update payment_orders set status='review' where id=${o.id}`
        return finish('unexpected-cancellation', true)
      }
      if (m.state === 'cancelled') return finish('duplicate-stop')
      await tx`update mandates set state='cancelled',cancelled=coalesce(cancelled,now()),confirmed=clock_timestamp(),"stopKind"=${e.kind === 'revoked' ? 'revoke' : 'cancel'} where contract=${o.id}`
      await tx`update notices set state='suppressed' where target=${o.id} and purpose in ('failure','renewal') and state='queued'`
      return finish(e.kind)
    }
    const validPeriod =
      e.period === 0
        ? o.status === 'pending'
        : !!m &&
          m.state === 'active' &&
          m.period + 1 === e.period &&
          new Date(e.occurred) >= new Date(m.due)
    const paused = !!m && (await tx`select from collection_holds where contract=${o.id}`).length > 0
    const late =
      validPeriod &&
      !!m &&
      e.period > 0 &&
      (
        await tx`select ${e.occurred}::timestamptz >= ((${m.anchor}::timestamptz at time zone 'Europe/Zurich')+make_interval(months=>${e.period + 1})) at time zone 'Europe/Zurich' as late`
      )[0].late
    const eligible =
      !paused &&
      !late &&
      e.kind !== 'refund' &&
      matches &&
      expected === e.amount &&
      validPeriod &&
      (!gift ||
        !!(
          await tx`select from gifts where contract=${o.id} and "endDay">(now() at time zone 'Europe/Zurich')::date`
        )[0]) &&
      (await available(
        tx,
        { animal: o.animal, campaign: o.campaign, campaignVersion: o.campaignVersion },
        e.period > 0,
      ))
    if (e.kind === 'failed') {
      if (!matches || expected !== e.amount) return finish('mismatch', true)
      if (!validPeriod) return finish('superseded')
      if (!m) {
        await tx`update payment_orders set status='failed' where id=${o.id}`
        await tx`delete from sponsor_names where pending=${o.id}`
      } else if (eligible) {
        await tx`update mandates set failure=least(failure,${e.occurred}) where contract=${o.id}`
        await enqueue(tx, o.payer, 'failure', o.id, 'failure:' + o.id + ':' + e.period)
      }
      return finish('failed')
    }
    if (e.kind === 'dispute') return finish('dispute', true)
    if (!['paid', 'refund'].includes(e.kind)) return finish('unknown-event', true)
    const refund = e.kind === 'refund'
    const amount = refund ? -e.amount : e.amount
    await tx`select pg_advisory_xact_lock(hashtextextended(${e.reference},2))`
    const [prior] =
      await tx`select * from ledger where provider=${e.method} and reference=${e.reference}`
    if (prior) {
      if (
        !matches ||
        prior.intent !== o.id ||
        prior.amount !== amount ||
        prior.period !== e.period ||
        prior.currency !== e.currency
      )
        return finish('conflicting-reference', true)
      return finish('duplicate')
    }
    const [balance] =
      await tx`select coalesce(sum(amount),0)::int as net from ledger where intent=${o.id} and period=${e.period} and accepted`
    const accepted = refund ? matches && amount < 0 && balance.net >= e.amount : eligible
    if (accepted && !refund && o.currency === 'EUR') {
      const [rate] = await tx`select settlement_rate(${e.occurred}) as day`
      if (!rate.day) return 'awaiting-rate'
    }
    const [entry] =
      await tx`insert into ledger(event,reference,intent,period,amount,currency,accepted)
 values(${event},${e.reference},${o.id},${e.period},${amount},${e.currency},${accepted}) returning id`
    if (!accepted) {
      if (o.status === 'pending')
        await tx`update payment_orders set status='review' where id=${o.id}`
      return finish(
        !matches || e.amount !== expected
          ? 'mismatch'
          : paused
            ? 'on-hold'
            : late
              ? 'late-period'
              : 'late-or-unexpected',
        true,
      )
    }
    if (refund) {
      if (m)
        await tx`update notices set state='suppressed' where target=${o.id} and purpose='renewal' and state='queued'`
      if ((!o.animal || gift) && balance.net === e.amount)
        await tx`update payment_orders set status='refunded' where id=${o.id}`
      return finish('refund', !!o.animal || e.amount !== o.rappen)
    }
    await tx`update payment_orders set status='paid' where id=${o.id}`
    if (gift) {
      await issue(tx, o.id, secret)
    } else if (o.animal) {
      if (m)
        await tx`update notices set state='suppressed' where target=${o.id} and purpose='failure' and state='queued'`
      if (e.amount >= recognition)
        await tx`update sponsor_names set pending=null where pending=${o.id} and person=${o.payer} and animal=${o.animal}`
      const anchor = m?.anchor ?? e.occurred
      const [period] =
        await tx`select ((${anchor}::timestamptz at time zone 'Europe/Zurich')+make_interval(months=>${e.period + 1})) at time zone 'Europe/Zurich' as due`
      await tx`insert into mandates(contract,state,anchor,due,period) values(${o.id},'active',${anchor},${period.due},${e.period})
 on conflict(contract) do update set due=excluded.due,period=excluded.period,failure=null`
      await tx`insert into coverage(contract,period,entry,starts,ends) values(${o.id},${e.period},${entry.id},${m?.due ?? anchor},${period.due})`
      if (!m)
        await tx`update direct_sponsorships set switched=${e.occurred} where online=${o.id} and switched is null`
    }
    if (o.payer || o.receiptEmail)
      await enqueue(tx, o.payer, 'receipt', o.id, 'receipt:' + entry.id)
    return finish('paid')
  })
}
