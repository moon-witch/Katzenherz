import { bindOrder, receive, type Merchant } from '../../src/lib/server/payments/journal'
import { report, syncJournal } from '../../src/lib/server/payments/settlements'
import { providerContract } from './providerContract'
import { recordSimulation } from '../../src/lib/server/payments/journal'
import { audience } from '../../src/lib/server/supporters/audience'
import { resolveCase } from '../../src/lib/server/payments/review'
import { scheduleRenewals, scheduleOverdue } from '../../src/lib/server/payments/renewals'
import { deliver } from '../../src/lib/server/supporters/delivery'
import { afterAll, expect, test, vi } from 'vitest'
import postgres from 'postgres'
import { local } from '../../ops/local/config'
import {
  checkout,
  cancel,
  reconcile,
  requestCancellation,
} from '../../src/lib/server/payments/payments'
import { results } from '../../src/lib/server/content/campaigns'
import { contributions, period } from '../../src/lib/server/supporters/impact'
import { donationAmount } from '../../src/lib/server/payments/quote'
if (!/\/kh_test_[a-f0-9]{32}$/.test(local.DATABASE_URL)) throw Error('Use pnpm integration')
const sql = postgres(local.DATABASE_URL)
afterAll(() => sql.end())
const uuid = () => crypto.randomUUID()
const animal = '00000000-0000-4000-8000-000000000010'
async function member() {
  const id = uuid()
  await sql`insert into users(id,name,email) values(${id},'Test',${id + '@example.test'})`
  return id
}
function quote(method = 'TWINT') {
  return { key: uuid(), animal, method, locale: 'de', rappen: 1500, campaign: null, consent: true }
}
// Older accounts can have overlapping contracts. Seed those records explicitly
// so history, reminders and cancellation remain covered after checkout deduplication.
async function legacyOrder(user: string, method = 'TWINT') {
  const [o] =
    await sql`insert into payment_orders(request,payer,animal,method,rappen,locale) values(gen_random_uuid(),${user},${animal},${method},1500,'de') returning id`
  return String(o.id)
}
async function event(
  id: string,
  kind: string,
  period = 0,
  occurred = '2026-01-31T12:00Z',
  ref: string = uuid(),
  amount = 1500,
  currency = 'CHF',
) {
  const key = uuid()
  await sql`insert into local_provider_events(id,reference,intent,method,account,currency,amount,kind,period,occurred)
 select ${key},${ref},id,method,'kh-local',${currency},${amount},${kind},${period},${occurred} from payment_orders where id=${id}`
  return key
}
async function access(user: string, instant: string, published: string | null = null) {
  const [row] = await sql`select has_access(${user},${animal},${published},${instant}) as allowed`
  return row.allowed
}
test.each(['PayPal', 'TWINT'])(
  'D3 D4 S5 S6 %s settlement races, expiry and recovery',
  async (method) => {
    const user = await member(),
      q = quote(method)
    for (const rappen of [1499, 1500.1])
      await expect(checkout(sql, user, { ...q, rappen })).rejects.toThrow()
    await expect(checkout(sql, null, q)).rejects.toThrow()
    const [id, repeat] = await Promise.all([checkout(sql, user, q), checkout(sql, user, q)])
    expect(id).toBe(repeat)
    expect(await access(user, '2026-02-01')).toBe(false)
    const ref = uuid(),
      key = await event(id, 'paid', 0, undefined, ref)
    await Promise.all([
      reconcile(sql, key),
      reconcile(sql, key),
      reconcile(sql, await event(id, 'paid', 0, undefined, ref)),
    ])
    expect(await sql`select from ledger where intent=${id}`).toHaveLength(1)
    expect(await access(user, '2026-02-28T11:59Z', '2025-01-01')).toBe(true)
    expect(await access(user, '2026-02-28T12:00Z', '2025-01-01')).toBe(false)
    expect(await access(user, '2026-04-01', '2026-01-31T12:00Z')).toBe(true)
    expect(await access(user, '2026-04-01', '2026-02-28T12:00Z')).toBe(false)
    for (const when of ['2026-02-28T12:00Z', '2026-03-02T12:00Z'])
      await reconcile(sql, await event(id, 'failed', 1, when))
    expect(await access(user, '2026-03-07T11:59:59Z')).toBe(true)
    expect(await access(user, '2026-03-07T12:00Z', '2026-03-02')).toBe(false)
    expect(await sql`select from notices where target=${id} and purpose='failure'`).toHaveLength(1)
    await reconcile(sql, await event(id, 'paid', 1, '2026-03-08T12:00Z'))
    expect(await reconcile(sql, await event(id, 'failed', 1, '2026-03-08T12:00Z'))).toBe(
      'superseded',
    )
    await expect(cancel(sql, uuid(), id)).rejects.toThrow()
    await cancel(sql, user, id)
    expect(await access(user, '2026-03-31T10:59Z')).toBe(true)
    expect(await access(user, '2026-03-31T11:00Z')).toBe(false)
    expect(await reconcile(sql, await event(id, 'paid', 2, '2026-04-01'))).toBe(
      'late-or-unexpected',
    )
    expect(await access(user, '2026-04-02')).toBe(false)
  },
)
test('D7 failed initial, mismatch and late checkout never grant access', async () => {
  for (const kind of ['failed', 'mismatch', 'closed']) {
    const user = await member()
    const id = await checkout(sql, user, quote())
    if (kind === 'closed') await sql`update animals set available=false where id=${animal}`
    try {
      const e = await event(
        id,
        kind === 'failed' ? kind : 'paid',
        0,
        undefined,
        uuid(),
        kind === 'mismatch' ? 1499 : 1500,
      )
      await reconcile(sql, e)
      expect(await access(user, '2026-02-01')).toBe(false)
      expect(await sql`select from payment_cases where event=${e}`).toHaveLength(
        kind === 'failed' ? 0 : 1,
      )
    } finally {
      if (kind === 'closed') await sql`update animals set available=true where id=${animal}`
    }
  }
})
test('D5 D6 guest settlement and refund once, closed campaign blocked', async () => {
  expect(donationAmount('10,05')).toBe(1005)
  for (const amount of ['1.235', '-1', '1e4', '0']) expect(donationAmount(amount)).toBeNull()
  const [campaign] = await sql`select id from campaigns where slug='winter'`
  const input = {
    ...quote(),
    receiptEmail: 'guest@example.test',
    animal: null,
    campaign: campaign.id,
  }
  const id = await checkout(sql, null, input)
  await reconcile(sql, await event(id, 'paid'))
  const key = await event(id, 'refund')
  await reconcile(sql, key)
  await reconcile(sql, key)
  const [row] =
    await sql`select sum(amount)::int as net from ledger where intent=${id} and accepted`
  expect(row.net).toBe(0)
  expect(await sql`select from mandates where contract=${id}`).toHaveLength(0)
  await sql`update campaigns set open=false where id=${campaign.id}`
  await expect(checkout(sql, null, { ...input, key: uuid() })).rejects.toThrow()
})
test('S5 expired shared history uses the union of paid periods, personal notes stay private', async () => {
  const user = await member(),
    other = await member()
  for (const start of ['2020-01-01', '2020-01-20', '2020-03-01']) {
    const id = await legacyOrder(user)
    await reconcile(sql, await event(id, 'paid', 0, start))
  }
  const id = await checkout(sql, other, quote())
  await reconcile(sql, await event(id, 'paid', 0, '2020-01-01'))
  for (const [date, allowed] of [
    ['2019-12-30', false],
    ['2020-01-01', true],
    ['2020-02-10', true],
    ['2020-02-20', false],
    ['2020-03-10', true],
    ['2020-04-02', false],
  ] as const) {
    const [post] =
      await sql`insert into supporter_updates(animal,author,content,published) values(${animal},${user},'{}',${date}) returning id`
    const [row] =
      await sql`select may_read_update(${user},u) as ok from supporter_updates u where id=${post.id}`
    expect(row.ok).toBe(allowed)
  }
  const [note] =
    await sql`insert into supporter_updates(animal,author,recipient,content,published) values(${animal},${other},${user},'{}','2020-01-16') returning id`
  const [row] =
    await sql`select may_read_update(${user},u) as ok,may_read_update(${other},u) as denied from supporter_updates u where id=${note.id}`
  expect(row).toMatchObject({ ok: true, denied: false })
  await expect(
    sql`update supporter_updates set recipient=null where id=${note.id}`,
  ).rejects.toThrow('immutable')
})

test('D7 missed settlement, refund and unmatched evidence on Zurich days', async () => {
  const { report, scheduleChecks } = await import('../../src/lib/server/payments/settlements')
  const id = await checkout(sql, null, {
    ...quote(),
    receiptEmail: 'guest@example.test',
    animal: null,
  })
  const ref = uuid()
  await event(id, 'paid', 0, '2019-04-01T22:30Z', ref)
  await event(id, 'paid', 0, '2019-04-01T22:31Z', ref)
  await event(id, 'refund', 0, '2019-04-02T22:30Z')
  await sql`insert into local_provider_events(id,reference,intent,method,account,currency,amount,kind,period,occurred) values(${uuid()},${uuid()},${uuid()},'TWINT','kh-local','CHF',1500,'paid',0,'2019-04-02T22:31Z')`
  await Promise.all([report(sql), report(sql)])
  await Promise.all([scheduleChecks(sql), scheduleChecks(sql)])
  expect(await sql`select from jobs where kind='settle'`).toHaveLength(1)
  const days =
    await sql`select provider,booked,jsonb_array_length(issues) as issues from settlement_reports where day between '2019-04-02' and '2019-04-03' order by day`
  expect(Array.from(days)).toEqual([
    { provider: '1500', booked: '1500', issues: 0 },
    { provider: '0', booked: '-1500', issues: 1 },
  ])
})

test('S4 scopes CHF totals to payer and settlement date across Zurich midnight', async () => {
  const payer = await member(),
    other = await member()
  const order = async (user: string | null) =>
    checkout(sql, user, {
      ...quote(),
      receiptEmail: user ? undefined : 'guest@example.test',
      animal: null,
    })
  const id = await order(payer)
  await order(payer)
  for (const target of [id, await order(other), await order(null)])
    await reconcile(sql, await event(target, 'paid', 0, '2024-03-31T21:59:59Z'))
  const refund = await event(id, 'refund', 0, '2024-03-31T22:00Z', uuid(), 450)
  await reconcile(sql, refund)
  await reconcile(sql, refund)
  await reconcile(sql, await event(id, 'refund', 0, '2024-04-01T10:00Z', uuid(), 1500))
  expect(
    await contributions(sql, payer, period(new URLSearchParams(), '2024-03-31')),
  ).toMatchObject({ total: 1500, refunds: 0 })
  expect(await contributions(sql, payer, { from: '2024-04-01', to: '2024-04-01' })).toMatchObject({
    total: -450,
    settled: 0,
  })
  const all = await contributions(sql, payer)
  expect(all.total).toBe(1050)
  expect(all.payments).toHaveLength(2)
  expect((await contributions(sql, other)).total).toBe(1500)
  for (const params of [
    'from=2024-03-01',
    'from=2024-05-01&to=2024-03-01',
    'period=all&period=all',
  ])
    expect(() => period(new URLSearchParams(params), '2024-01-01')).toThrow()
})

test('S4 campaign results survive closure, omit unpublished drafts, late payments and duplicates', async () => {
  const slug = uuid()
  const [c] =
    await sql`insert into campaigns(slug,title,purpose,target,closes) values(${slug},'Test','Test',100000,now()+interval '1 day') returning id`
  expect(await results(sql, slug)).toHaveLength(0)
  await sql`update campaigns set open=true where id=${c.id}`
  const payer = await member()
  const create = (user: string | null) =>
    checkout(sql, user, {
      ...quote(),
      receiptEmail: user ? undefined : 'guest@example.test',
      animal: null,
      campaign: c.id,
    })
  const a = await create(null),
    b = await create(payer),
    late = await create(payer)
  const ref = uuid()
  await reconcile(sql, await event(a, 'paid', 0, undefined, ref))
  await reconcile(sql, await event(a, 'paid', 0, undefined, ref))
  await reconcile(sql, await event(b, 'paid'))
  expect((await results(sql, slug))[0]).toMatchObject({ total: 3000, open: true })
  await sql`update campaigns set open=false where id=${c.id}`
  await expect(create(null)).rejects.toThrow()
  await reconcile(sql, await event(late, 'paid'))
  await reconcile(sql, await event(b, 'refund', 0, undefined, uuid(), 125))
  expect((await results(sql, slug))[0]).toMatchObject({
    total: 2875,
    settled: 3000,
    refunds: 125,
    open: false,
  })
  expect((await contributions(sql, payer)).total).toBe(1375)
})

test.each(['TWINT', 'PayPal'])(
  'D4 %s revocation is scoped, durable and replay safe',
  async (method) => {
    const user = await member()
    const id = await checkout(sql, user, quote(method))
    const other = await legacyOrder(user, method)
    await reconcile(sql, await event(id, 'paid'))
    await reconcile(sql, await event(other, 'paid', 0, '2026-04-01'))
    const key = 'stop:' + id
    await expect(cancel(sql, await member(), id, 'revoke')).rejects.toThrow()
    await Promise.all([1, 2].map(() => cancel(sql, user, id, 'revoke')))
    await expect(cancel(sql, user, id)).rejects.toThrow()
    expect(await sql`select from jobs where operation=${key}`).toHaveLength(1)
    expect(
      await sql`select from audit where target=${id} and action='mandate-revoke'`,
    ).toHaveLength(1)
    await expect(requestCancellation(sql, key, method)).rejects.toThrow(/unavailable/)
    expect(await reconcile(sql, await event(id, 'paid', 1, '2026-03-01'))).toBe(
      'late-or-unexpected',
    )
    await Promise.all([1, 2].map(() => requestCancellation(sql, key)))
    await cancel(sql, user, id, 'revoke')
    expect(
      await sql`select from local_provider_events where intent=${id} and result='revoked'`,
    ).toHaveLength(1)
    expect(
      await sql`select from mandates where contract=${id} and state='cancelled' and confirmed is not null and "stopKind"='revoke'`,
    ).toHaveLength(1)
    expect(await sql`select from mandates where contract=${other} and state='active'`).toHaveLength(
      1,
    )
    expect(await access(user, '2026-02-28T11:59Z')).toBe(true)
    expect(await access(user, '2026-02-28T12:00Z')).toBe(false)
    expect(await access(user, '2026-03-01', '2026-02-01')).toBe(true)
    expect(await access(user, '2026-04-02')).toBe(true)
  },
)

test('D4 provider stop closes grace and blocks out-of-order activation', async () => {
  const user = await member()
  const id = await checkout(sql, user, quote())
  await reconcile(sql, await event(id, 'paid'))
  await reconcile(sql, await event(id, 'failed', 1, '2026-02-28T12:00Z'))
  expect(await access(user, '2026-03-01')).toBe(true)
  expect(await reconcile(sql, await event(id, 'revoked'))).toBe('revoked')
  expect(await reconcile(sql, await event(id, 'cancelled'))).toBe('duplicate-stop')
  expect(await access(user, '2026-03-01')).toBe(false)
  expect(
    await sql`select from notices where target=${id} and purpose='failure' and state='suppressed'`,
  ).toHaveLength(1)
  const pending = await checkout(sql, user, quote())
  expect(await reconcile(sql, await event(pending, 'revoked'))).toBe('unexpected-cancellation')
  expect(await reconcile(sql, await event(pending, 'paid'))).toBe('late-or-unexpected')
  expect(await sql`select from mandates where contract=${pending}`).toHaveLength(0)
})

const smtp = vi.hoisted(() => vi.fn())
vi.mock('nodemailer', () => ({ createTransport: () => ({ sendMail: smtp }) }))

async function upcoming(user: string, method = 'TWINT') {
  const contract = await legacyOrder(user, method)
  await reconcile(sql, await event(contract, 'paid', 0, new Date().toISOString()))
  await sql`update mandates set due=now()+interval '12 hours' where contract=${contract}`
  return contract
}
const reminders = (contract: string) => sql`select n.id,n.state,j.operation from notices n
join jobs j on j.operation='notice:'||n.id where n.target=${contract} and n.purpose='renewal' order by n.created`

test('D4 concurrent scans, current language, essential reminder, replay and distinct next date', async () => {
  const user = await member()
  const one = await upcoming(user),
    two = await upcoming(user, 'PayPal')
  await scheduleRenewals(sql, 24)
  expect(await reminders(one)).toHaveLength(0)
  await sql`update users set "emailVerified"=true where id=${user}`
  await scheduleRenewals(sql, 6)
  expect(await reminders(one)).toHaveLength(0)
  await Promise.all([24, 72, 48].map((hours) => scheduleRenewals(sql, hours)))
  await scheduleRenewals(sql, 24)
  expect(await reminders(one)).toHaveLength(1)
  expect(await reminders(two)).toHaveLength(1)
  await sql`insert into preferences(member,locale,shared,personal,answers) values(${user},'el',false,false,false)`
  smtp.mockResolvedValueOnce({ accepted: [user + '@example.test'] })
  const [notice] = await reminders(one)
  await deliver(sql, notice.operation)
  await deliver(sql, notice.operation)
  expect(smtp).toHaveBeenCalledTimes(1)
  expect(smtp).toHaveBeenCalledWith(
    expect.objectContaining({
      to: user + '@example.test',
      subject: 'Επόμενη μηνιαία πληρωμή',
      text: expect.stringContaining('/el/mein-bereich/zahlungen'),
    }),
  )
  expect((await reminders(one))[0].state).toBe('accepted')
  await sql`update mandates set due=due+interval '1 hour' where contract=${one}`
  await scheduleRenewals(sql, 24)
  expect(await reminders(one)).toHaveLength(2)
  smtp.mockRejectedValueOnce(Error('Disconnected'))
  const next = (await reminders(one))[1]
  await deliver(sql, next.operation)
  await scheduleRenewals(sql, 24)
  await deliver(sql, next.operation)
  expect((await reminders(one)).map((n) => n.state)).toEqual(['accepted', 'uncertain'])
  expect(smtp).toHaveBeenCalledTimes(2)
})

test('D4 stops suppress queued advance notices and stale jobs cannot deliver', async () => {
  const user = await member()
  await sql`update users set "emailVerified"=true where id=${user}`
  const ids = await Promise.all(Array.from({ length: 8 }, () => upcoming(user)))
  const [first, second, external, changed, overdue, failed, unverified, pending] = ids
  await scheduleRenewals(sql, 24)
  await cancel(sql, user, first)
  await cancel(sql, user, second, 'revoke')
  await reconcile(sql, await event(external, 'revoked'))
  for (const id of [first, second, external])
    expect((await reminders(id))[0].state).toBe('suppressed')
  await sql`update mandates set due=due+interval '5 days' where contract=${changed}`
  await sql`update mandates set due=now() where contract=${overdue}`
  await sql`update mandates set failure=now() where contract=${failed}`
  await event(pending, 'cancelled')
  smtp.mockClear()
  for (const id of [...ids.filter((x) => x !== unverified), unverified]) {
    if (id === unverified) await sql`update users set "emailVerified"=false where id=${user}`
    const [job] = await reminders(id)
    await deliver(sql, job.operation)
    expect((await reminders(id))[0].state).toBe('suppressed')
  }
  await scheduleRenewals(sql, 24)
  expect(smtp).not.toHaveBeenCalled()
  expect(await sql`select from notices where purpose='renewal' and recipient=${user}`).toHaveLength(
    ids.length,
  )
})

test('D6 lock waits respect the deadline and closed refunds cannot overdraw', async () => {
  const slug = uuid()
  const [c] =
    await sql`insert into campaigns(slug,title,purpose,target,closes,open) values(${slug},'Test','Test',100000,now()+interval '1 hour',true) returning id`
  const create = () =>
    checkout(sql, null, {
      ...quote(),
      receiptEmail: 'guest@example.test',
      animal: null,
      campaign: c.id,
    })
  const paid = await create(),
    late = await create()
  await reconcile(sql, await event(paid, 'paid'))
  const pending = await event(late, 'paid')
  let attempted!: Promise<unknown>, settled!: Promise<string>
  await sql.begin(async (tx) => {
    await tx`update campaigns set closes=clock_timestamp()+interval '250 milliseconds' where id=${c.id}`
    attempted = expect(create()).rejects.toThrow()
    settled = reconcile(sql, pending)
    await tx`select pg_sleep(0.35)`
  })
  await attempted
  expect(await settled).toBe('late-or-unexpected')
  expect(await sql`select from payment_cases where event=${pending}`).toHaveLength(1)
  const ref = uuid()
  const refund = async (amount: number, key = uuid()) =>
    reconcile(sql, await event(paid, 'refund', 0, undefined, key, amount))
  expect((await Promise.all([refund(500, ref), refund(500, ref)])).sort()).toEqual([
    'duplicate',
    'refund',
  ])
  expect(await refund(1001)).not.toBe('refund')
  expect((await results(sql, slug))[0]).toMatchObject({ total: 1000, refunds: 500, open: false })
  expect(await refund(1000)).toBe('refund')
  expect((await results(sql, slug))[0]).toMatchObject({ total: 0, refunds: 1500, settled: 1500 })
  expect(await sql`select from payment_orders where id=${paid} and status='refunded'`).toHaveLength(
    1,
  )
})

test('one live sponsorship per person and cat, gift prices remain valid monthly amounts', async () => {
  const user = await member()
  const results = await Promise.allSettled(
    [4500, 9000].map((rappen) => checkout(sql, user, { ...quote(), rappen })),
  )
  expect(results.filter((x) => x.status === 'fulfilled')).toHaveLength(1)
  const [order] = await sql`select id,rappen from payment_orders where payer=${user}`
  expect(
    await reconcile(sql, await event(order.id, 'paid', 0, undefined, uuid(), order.rappen)),
  ).toBe('paid')
  await expect(checkout(sql, user, quote())).rejects.toThrow()
  expect(await sql`select from mandates where contract=${order.id}`).toHaveLength(1)
  expect(await sql`select from gifts where contract=${order.id}`).toHaveLength(0)
  expect(await sql`select from sponsor_names where person=${user}`).toHaveLength(0)
  await cancel(sql, user, order.id)
  await requestCancellation(sql, 'stop:' + order.id)
  await expect(checkout(sql, user, quote())).resolves.toBeTruthy()
})
test('public recognition requires consent and a confirmed payment, then survives cancellation', async () => {
  const user = await member()
  await expect(checkout(sql, user, { ...quote(), rappen: 4999, display: 'Ada' })).rejects.toThrow()
  const id = await checkout(sql, user, { ...quote(), rappen: 5000, display: 'Ada' })
  const publicNames = () =>
    sql`select display from sponsor_names where person=${user} and pending is null`
  expect(await publicNames()).toHaveLength(0)
  await reconcile(sql, await event(id, 'paid', 0, undefined, uuid(), 5000))
  expect(await publicNames()).toHaveLength(1)
  await cancel(sql, user, id)
  await requestCancellation(sql, 'stop:' + id)
  expect(await publicNames()).toHaveLength(1)
})

// Characterize the audit reproductions before changing their respective policies.
async function monthlyFixture(amount = 1500, date = '2026-01-31T12:00Z') {
  const user = await member(),
    id = await checkout(sql, user, {
      ...quote(),
      rappen: amount,
      display: amount >= 5000 ? 'Ada' : undefined,
    })
  expect(await reconcile(sql, await event(id, 'paid', 0, date, uuid(), amount))).toBe('paid')
  return { user, id }
}
test('F1 a reviewed first payment cannot be retried without resolution', async () => {
  const user = await member(),
    id = await checkout(sql, user, quote())
  expect(await reconcile(sql, await event(id, 'paid', 0, undefined, uuid(), 1499))).toBe('mismatch')
  expect(await reconcile(sql, await event(id, 'paid'))).toBe('late-or-unexpected')
  await expect(checkout(sql, user, quote())).rejects.toThrow()
  expect(
    await sql`select id from open_sponsorships where id=${id} and status='review'`,
  ).toHaveLength(1)
})
test('F3 withdrawal wins over a stale checkout and a delayed settlement', async () => {
  const user = await member(),
    q = { ...quote(), rappen: 5000 }
  const id = await checkout(sql, user, { ...q, display: 'Ada' })
  expect(await checkout(sql, user, q)).toBe(id)
  await expect(checkout(sql, user, { ...q, display: 'Ada' })).rejects.toThrow()
  await reconcile(sql, await event(id, 'paid', 0, undefined, uuid(), 5000))
  expect(
    await sql`select from sponsor_names where person=${user} and pending is null`,
  ).toHaveLength(0)
})
test('F3 withdrawal also wins if settlement commits first', async () => {
  const user = await member(),
    q = { ...quote(), rappen: 5000 }
  const id = await checkout(sql, user, { ...q, display: 'Ada' })
  await reconcile(sql, await event(id, 'paid', 0, undefined, uuid(), 5000))
  expect(await checkout(sql, user, q)).toBe(id)
  expect(await sql`select from sponsor_names where person=${user}`).toHaveLength(0)
})
test('F4 old renewal price is an amount mismatch', async () => {
  const { id } = await monthlyFixture()
  await sql`update mandates set "nextAmount"=5000 where contract=${id}`
  expect(await reconcile(sql, await event(id, 'paid', 1, '2026-03-01'))).toBe('mismatch')
})
test('L2 full refund nets to zero and preserves history', async () => {
  const { user, id } = await monthlyFixture(5000)
  expect(await reconcile(sql, await event(id, 'refund', 0, undefined, uuid(), 5000))).toBe('refund')
  expect((await contributions(sql, user)).total).toBe(0)
  expect(await sql`select from mandates where contract=${id} and state='active'`).toHaveLength(1)
  expect(await sql`select from qualified_sponsors where person=${user}`).toHaveLength(1)
  expect(
    await sql`select from sponsor_names where person=${user} and pending is null`,
  ).toHaveLength(1)
  expect(await access(user, '2026-02-01')).toBe(true)
})
test('L1 prevent restart within already paid term', async () => {
  const now = new Date().toISOString(),
    { user, id } = await monthlyFixture(1500, now)
  await cancel(sql, user, id)
  await reconcile(sql, await event(id, 'cancelled', 0, now))
  await expect(checkout(sql, user, quote())).rejects.toThrow()
  expect(await access(user, now)).toBe(true)
})
test('D1 only matching paid evidence can cover a period', async () => {
  const { id } = await monthlyFixture()
  await expect(
    sql`insert into coverage(contract,period,entry,starts,ends) select contract,period+1,entry,starts,ends from coverage where contract=${id}`,
  ).rejects.toMatchObject({ code: '23505' })
  await expect(sql`update coverage set period=2 where contract=${id}`).rejects.toMatchObject({
    code: '23503',
  })
  await expect(sql`update ledger set accepted=false where intent=${id}`).rejects.toThrow(
    'compensating',
  )
  await sql`update mandates set "nextAmount"=2700 where contract=${id}`
  expect(
    Array.from(
      await sql`select effective_period,amount from contribution_terms where contract=${id} order by version`,
    ),
  ).toEqual([
    { effective_period: 0, amount: 1500 },
    { effective_period: 1, amount: 2700 },
  ])
})
test('D2 direct switches require matching donor and coverage', async () => {
  const { id, user } = await monthlyFixture(),
    donor = uuid()
  await sql`insert into direct_donors(id,email,name,language,address,phone,history,member,accepted,delivery) values(${donor},${user + '@example.test'},'Example','de','','','[]',${user},now(),'accepted')`
  await sql`insert into direct_sponsorships(donor,animal,amount,starts) values(${donor},${animal},1500,current_date-10)`
  const wrong = await legacyOrder(await member()),
    pending = await legacyOrder(user)
  for (const target of [wrong, pending, null])
    await expect(
      sql`update direct_sponsorships set online=${target},switched=now() where donor=${donor}`,
    ).rejects.toMatchObject({ code: '23514' })
  await sql`update direct_sponsorships set online=${id},switched=now() where donor=${donor}`
  await sql.begin(async (tx) => {
    expect(
      await tx`select from (${audience(tx)}) p where person=${user} and animal=${animal}`,
    ).toHaveLength(1)
  })
  expect(
    await sql`select from sponsorship_records r join direct_sponsorships s using(relationship) where s.donor=${donor} and r.kind='monthly'`,
  ).toHaveLength(1)
})
test('E1 earlier failure arrives second', async () => {
  const { id, user } = await monthlyFixture()
  for (const d of ['2026-03-03', '2026-03-01'])
    await reconcile(sql, await event(id, 'failed', 1, d))
  expect(await access(user, '2026-03-07T23:59:59Z')).toBe(true)
  expect(await access(user, '2026-03-08')).toBe(false)
})
test('L3 a full period late requires review', async () => {
  const { id, user } = await monthlyFixture()
  expect(await reconcile(sql, await event(id, 'paid', 1, '2026-04-04'))).toBe('late-period')
  expect(await sql`select from collection_holds where contract=${id}`).toHaveLength(1)
  expect(await access(user, '2026-04-04')).toBe(false)
})
test('two competing payments produce only one accepted renewal', async () => {
  const { id } = await monthlyFixture()
  const calls = await Promise.all([
    event(id, 'paid', 1, '2026-03-01'),
    event(id, 'paid', 1, '2026-03-01'),
  ])
  expect((await Promise.all(calls.map((e) => reconcile(sql, e)))).sort()).toEqual([
    'late-or-unexpected',
    'paid',
  ])
  expect(await sql`select from ledger where intent=${id} and period=1 and accepted`).toHaveLength(1)
})
test.each([true, false])('B3 donation confirmation exactly once, member=%s', async (signedIn) => {
  const user = signedIn ? await member() : null
  if (user) await sql`update users set "emailVerified"=true where id=${user}`
  const q = { ...quote(), animal: null, receiptEmail: user ? undefined : 'guest@example.test' }
  const id = await checkout(sql, user, q)
  await expect(
    checkout(sql, user, { ...q, receiptEmail: 'changed@example.test' }),
  ).rejects.toThrow()
  const payment = await event(id, 'paid')
  await reconcile(sql, payment)
  await reconcile(sql, payment)
  const rows = await sql`select id from notices where target=${id} and purpose='receipt'`
  expect(rows).toHaveLength(1)
  smtp.mockClear().mockResolvedValue({ accepted: ['ok'] })
  await Promise.all([deliver(sql, 'notice:' + rows[0].id), deliver(sql, 'notice:' + rows[0].id)])
  expect(smtp).toHaveBeenCalledTimes(1)
  expect(smtp).toHaveBeenCalledWith(
    expect.objectContaining({
      to: user ? user + '@example.test' : q.receiptEmail,
      text: expect.stringContaining('CHF 15.00'),
    }),
  )
})
test('B3 guest email is required and validated', async () => {
  for (const receiptEmail of [undefined, 'invalid'])
    await expect(checkout(sql, null, { ...quote(), animal: null, receiptEmail })).rejects.toThrow()
})
test('F1 reviewed orders require current evidence and explicit confirmation to retry', async () => {
  const user = await member(),
    id = await checkout(sql, user, quote()),
    fields = new FormData()
  fields.set('resolve', 'release')
  fields.set('reason', 'Provider confirmed no settlement')
  fields.set('verified', 'yes')
  fields.set('evidence', 'none')
  const close = () =>
    sql.begin((tx) => resolveCase(tx, '00000000-0000-4000-8000-000000000001', id, uuid(), fields))
  const receipt = await event(id, 'paid', 0, undefined, uuid(), 1499)
  expect(await close()).toBe(false)
  await reconcile(sql, receipt)
  expect(await close()).toBe(false)
  fields.set('evidence', receipt)
  expect((await Promise.all([close(), close()])).sort()).toEqual([false, true])
  expect(await sql`select from payment_resolutions where contract=${id}`).toHaveLength(1)
  await expect(checkout(sql, user, quote())).resolves.toBeTruthy()
  expect(await reconcile(sql, await event(id, 'paid'))).toBe('late-or-unexpected')
  expect(await sql`select from mandates where contract=${id}`).toHaveLength(0)
})
test('E2 conflicting pending outcomes at one timestamp require review in either order', async () => {
  for (const order of [
    ['paid', 'failed'],
    ['failed', 'paid'],
  ]) {
    const id = await checkout(sql, await member(), quote())
    const pending = await Promise.all(order.map((kind) => event(id, kind)))
    for (const e of pending) expect(await reconcile(sql, e)).toBe('ambiguous')
    expect(await sql`select from mandates where contract=${id}`).toHaveLength(0)
  }
})
test('A1 unrelated provider references may coincide', async () => {
  const reference = uuid()
  for (const method of ['TWINT', 'PayPal']) {
    const id = await checkout(sql, await member(), quote(method))
    expect(await reconcile(sql, await event(id, 'paid', 0, undefined, reference))).toBe('paid')
  }
  expect(await sql`select from ledger where reference=${reference} and accepted`).toHaveLength(2)
})
async function unpaid(method = 'TWINT') {
  const user = await member()
  const id = await checkout(sql, user, quote(method))
  expect(await reconcile(sql, await event(id, 'paid', 0, new Date().toISOString()))).toBe('paid')
  await sql`update users set "emailVerified"=true where id=${user}`
  await sql`update mandates set anchor=now()-interval '1 month 2 days',due=now()-interval '1 day' where contract=${id}`
  await Promise.all([scheduleOverdue(sql), scheduleOverdue(sql)])
  const [notice] = await sql`select id from overdue_notices where contract=${id}`
  return { id, user, notice: notice.id as string }
}
test.each(['TWINT', 'PayPal'])(
  '%s overdue notice is sent once and only an unpaid agreement stops after two weeks',
  async (method) => {
    const { id, notice } = await unpaid(method)
    smtp.mockClear().mockResolvedValue({ accepted: ['member@example.test'] })
    await Promise.all([deliver(sql, 'notice:' + notice), deliver(sql, 'notice:' + notice)])
    expect(smtp).toHaveBeenCalledTimes(1)
    expect(smtp).toHaveBeenCalledWith(
      expect.objectContaining({ text: expect.stringContaining('14 Tagen') }),
    )
    await sql`update notices set sent_at=now()-interval '335 hours' where id=${notice}`
    await scheduleOverdue(sql)
    expect(await sql`select from mandates where contract=${id} and state='active'`).toHaveLength(1)
    await sql`update notices set sent_at=now()-interval '336 hours' where id=${notice}`
    await Promise.all([scheduleOverdue(sql), scheduleOverdue(sql)])
    expect(await sql`select from notices where target=${id} and purpose='failure'`).toHaveLength(1)
    expect(await sql`select from jobs where operation=${'stop:' + id}`).toHaveLength(1)
    await requestCancellation(sql, 'stop:' + id)
    expect(await sql`select from mandates where contract=${id} and state='cancelled'`).toHaveLength(
      1,
    )
  },
)
test('recovery, pending journal entries and failed mail do not trigger automatic stops', async () => {
  const { id, notice } = await unpaid()
  await sql`update notices set state='failed',created=now()-interval '20 days' where id=${notice}`
  await scheduleOverdue(sql)
  expect(await sql`select from mandates where contract=${id} and state='active'`).toHaveLength(1)
  const payment = await event(id, 'paid', 1, new Date().toISOString())
  await sql`update notices set state='accepted',sent_at=now()-interval '337 hours' where id=${notice}`
  await scheduleOverdue(sql)
  expect(await reconcile(sql, payment)).toBe('paid')
  await scheduleOverdue(sql)
  expect(await sql`select from jobs where operation=${'stop:' + id}`).toHaveLength(0)
})
test('refund hold blocks collection until reviewed', async () => {
  const { id } = await monthlyFixture()
  await reconcile(sql, await event(id, 'refund'))
  expect(await reconcile(sql, await event(id, 'paid', 1, '2026-03-01'))).toBe('on-hold')
  const [item] = await sql`select * from payment_summary where id=${id}`
  expect(item.paused).toBe(true)
  const fields = new FormData()
  for (const [k, v] of Object.entries({
    reason: 'Reconciled with provider',
    verified: 'yes',
    resolve: 'resume',
    evidence: item.evidence,
  }))
    fields.set(k, v)
  expect(
    await sql.begin((tx) =>
      resolveCase(tx, '00000000-0000-4000-8000-000000000001', id, uuid(), fields),
    ),
  ).toBe(true)
  expect(await sql`select from collection_holds where contract=${id}`).toHaveLength(0)
})
test('F9 notify a changed amount after an accepted reminder exactly once', async () => {
  const user = await member(),
    id = await upcoming(user)
  await sql`update users set "emailVerified"=true where id=${user}`
  await scheduleRenewals(sql, 24)
  const [first] = await reminders(id)
  smtp.mockClear().mockResolvedValue({ accepted: ['member@example.test'] })
  await deliver(sql, first.operation)
  await sql`update mandates set "nextAmount"=5000 where contract=${id}`
  await Promise.all([scheduleRenewals(sql, 24), scheduleRenewals(sql, 24)])
  const notices = await reminders(id)
  expect(notices).toHaveLength(2)
  await deliver(sql, notices[1].operation)
  await scheduleRenewals(sql, 24)
  expect(await reminders(id)).toHaveLength(2)
  expect(smtp.mock.calls[1][0].text).toContain('50,00')
})

test('overdue email waits for pending evidence and reuses only an unsent job', async () => {
  const { id, notice } = await unpaid()
  const pending = await event(id, 'failed', 1, new Date().toISOString())
  smtp.mockClear().mockResolvedValue({ accepted: ['member@example.test'] })
  const operation = 'notice:' + notice
  await deliver(sql, operation)
  expect(smtp).not.toHaveBeenCalled()
  await sql`update jobs set done=now() where operation=${operation}`
  await scheduleOverdue(sql)
  expect(await sql`select from notices where id=${notice} and state='suppressed'`).toHaveLength(1)
  await reconcile(sql, pending)
  await Promise.all([scheduleOverdue(sql), scheduleOverdue(sql)])
  expect(await sql`select from jobs where operation=${operation} and done is null`).toHaveLength(1)
  await deliver(sql, operation)
  await scheduleOverdue(sql)
  await deliver(sql, operation)
  expect(smtp).toHaveBeenCalledTimes(1)
})
test('incremental Zurich settlements agree with full verification after late evidence', async () => {
  const { report } = await import('../../src/lib/server/payments/settlements')
  const { recordSimulation } = await import('../../src/lib/server/payments/journal')
  const reference = uuid(),
    externalId = uuid()
  for (const provider of ['PayPal', 'TWINT']) {
    const intent = await legacyOrder(await member(), provider)
    const data = { provider, externalId, intent, reference, amount: 1500, period: 0, kind: 'paid' }
    const [a, b] = await Promise.all([recordSimulation(sql, data), recordSimulation(sql, data)])
    expect(a).toBe(b)
    await expect(recordSimulation(sql, { ...data, amount: 1600 })).rejects.toThrow('Conflicting')
    await reconcile(sql, a)
  }
  expect(await sql`select from ledger where reference=${reference} and accepted`).toHaveLength(2)
  const id = await legacyOrder(await member())
  await event(id, 'paid', 0, '2016-01-02T23:30Z')
  await report(sql, undefined, true)
  const read = async () =>
    Array.from(
      await sql`select day::text,provider,booked,issues from settlement_reports order by day`,
    )
  const [before] = await sql`select checked::text from settlement_reports where day='2016-01-03'`
  await event(id, 'refund', 0, '2016-01-03T23:30Z')
  await report(sql)
  const incremental = await read()
  expect(incremental.find((r) => r.day === '2016-01-04')?.booked).toBe('-1500')
  expect(
    (await sql`select checked::text from settlement_reports where day='2016-01-03'`)[0],
  ).toEqual(before)
  await report(sql, undefined, true)
  expect(await read()).toEqual(incremental)
})
test('bounded account history keeps exact totals across tied dates and scopes cursors', async () => {
  const { overview } = await import('../../src/lib/server/payments/giving')
  const payer = await member(),
    order = await legacyOrder(payer)
  await sql`with ev as (insert into local_provider_events(id,reference,intent,method,account,currency,amount,kind,period,occurred,processed,result)
 select gen_random_uuid(),gen_random_uuid()::text,${order},'TWINT','kh-local','CHF',1500,'paid',i,'2021-01-01'::timestamp+(i/3)*interval '1 month',now(),'paid' from generate_series(1,101)i returning *)
 insert into ledger(event,reference,intent,period,amount,currency,accepted) select id,reference,intent,period,amount,currency,true from ev`
  let before: string | null = null
  const seen = new Set<string>()
  do {
    const page = await contributions(sql, payer, null, before)
    expect(page.total).toBe(151500)
    expect(page.payments.length).toBeLessThanOrEqual(25)
    for (const p of page.payments) seen.add(p.entry)
    before = page.next
  } while (before)
  expect(seen.size).toBe(101)
  const summary = await overview({ locals: { member: payer, db: { $client: sql } } as App.Locals })
  expect(summary.total).toBe(151500)
  expect(JSON.stringify(summary).length).toBeLessThan(1024)
  expect(summary).not.toHaveProperty('payments')
  expect((await contributions(sql, payer, null, uuid())).payments).toHaveLength(0)
})
test('payment search pages orders once and still finds an old event', async () => {
  const { paymentSearch } = await import('../../src/lib/server/payments/search')
  const payer = await member(),
    tag = uuid(),
    ids = []
  for (let i = 0; i < 27; i++) {
    const id = await legacyOrder(payer)
    ids.push(id)
    await event(id, 'paid', 0, '2020-01-01', tag + '-' + i)
  }
  await sql`insert into local_provider_events(id,reference,intent,method,account,currency,amount,kind,period,occurred,processed)
 select gen_random_uuid(),${tag}||'-later-'||i,${ids[26]},'TWINT','kh-local','CHF',1500,'paid',i,now(),now() from generate_series(1,110)i`
  const first = await paymentSearch(sql, new URLSearchParams({ q: tag }))
  expect(first.items).toHaveLength(25)
  const last = await paymentSearch(sql, new URLSearchParams({ q: tag, before: first.next! }))
  expect(new Set([...first.items, ...last.items].map((r) => r.id))).toEqual(new Set(ids))
  expect(last.next).toBeNull()
  const old = await paymentSearch(sql, new URLSearchParams({ q: tag + '-26' }))
  expect(old.items[0].reference).toBe(tag + '-26')
})

test.each(['TWINT', 'PayPal'])(
  'paused %s checkout preserves replay, reconciliation and cancellation',
  async (method) => {
    const { reconciliationHealth } = await import('../../src/lib/server/payments/settlements')
    const user = await member(),
      q = { ...quote(method), rappen: 2575 }
    const id = await checkout(sql, user, q)
    const payment = await event(id, 'paid', 0, undefined, uuid(), 2575)
    vi.stubEnv('KH_PAUSED_CHECKOUTS', 'monthly:' + method)
    try {
      await expect(checkout(sql, await member(), quote(method))).rejects.toThrow('Checkout paused')
      expect(await checkout(sql, user, q)).toBe(id)
      expect((await reconciliationHealth(sql)).pending).toBeGreaterThan(0)
      expect(await reconcile(sql, payment)).toBe('paid')
      await cancel(sql, user, id)
      await requestCancellation(sql, 'stop:' + id)
      expect((await sql`select state from mandates where contract=${id}`)[0].state).toBe(
        'cancelled',
      )
      expect(await checkout(sql, user, { ...quote(method), animal: null })).toBeTruthy()
    } finally {
      vi.unstubAllEnvs()
    }
  },
)

test('EUR orders keep native evidence, aggregate in CHF and fully reverse split refunds', async () => {
  const slug = uuid(),
    payer = await member()
  const [c] =
    await sql`insert into campaigns(slug,title,purpose,target,closes,open) values(${slug},'Test','Test',100000,now()+interval '1 day',true) returning id`
  const q = { ...quote('PayPal'), animal: null, campaign: c.id, currency: 'EUR' }
  await expect(checkout(sql, payer, { ...q, method: 'TWINT' })).rejects.toThrow()
  const id = await checkout(sql, payer, q)
  await expect(checkout(sql, payer, { ...q, currency: 'CHF' })).rejects.toThrow()
  const post = async (kind: string, amount: number, date = '2026-12-25T10:00Z') =>
    reconcile(sql, await event(id, kind, 0, date, uuid(), amount, 'EUR'))
  expect(await post('paid', 1500)).toBe('paid')
  expect(
    await sql`select "rateDay"::text as day,"reportingChf"::int chf from ledger where intent=${id}`,
  ).toMatchObject([{ day: '2026-12-24', chf: 1387 }])
  const donor = { locals: { member: payer, db: { $client: sql } } as App.Locals }
  const { overview } = await import('../../src/lib/server/payments/giving')
  expect(await overview(donor)).toMatchObject({
    total: 1387,
    amounts: [{ currency: 'EUR', amount: 1500 }],
    participation: [{ campaign: c.id, currency: 'EUR', amount: 1500 }],
  })
  await expect(sql`update payment_orders set currency='CHF' where id=${id}`).rejects.toThrow()
  const other = await checkout(sql, payer, { ...q, key: uuid(), currency: 'CHF' })
  await reconcile(sql, await event(other, 'paid'))
  const { report } = await import('../../src/lib/server/payments/settlements')
  await report(sql)
  const [summary] =
    await sql`select "eurProvider","eurBooked" from settlement_reports where day='2026-12-25'`
  expect(summary).toMatchObject({ eurProvider: '1500', eurBooked: '1500' })
  expect((await results(sql, slug))[0].total).toBe(2887)
  expect(await contributions(sql, payer)).toMatchObject({
    total: 2887,
    amounts: [
      { currency: 'CHF', settled: 1500, refunds: 0, total: 1500 },
      { currency: 'EUR', settled: 1500, refunds: 0, total: 1500 },
    ],
    payments: [
      { amount: 1500, currency: 'EUR' },
      { amount: 1500, currency: 'CHF' },
    ],
  })
  expect(await post('refund', 7, '2027-01-03T10:00Z')).toBe('refund')
  expect(await post('refund', 1493, '2027-01-05T10:00Z')).toBe('refund')
  expect((await results(sql, slug))[0]).toMatchObject({ total: 1500, refunds: 1387 })
  expect((await overview(donor)).amounts).toMatchObject([{ currency: 'CHF', amount: 1500 }])
  expect((await contributions(sql, payer)).amounts[1]).toEqual({
    currency: 'EUR',
    settled: 1500,
    refunds: 1500,
    total: 0,
  })
  const [annual] =
    await sql`select sum(amount)::int net,bool_and(cross_year) flagged from annual_evidence where payer=${payer} and id in (select id from ledger where intent=${id})`
  expect(annual).toMatchObject({ net: 0, flagged: true })
})
test('EUR sponsorships wait for rates, reject mismatches and create coverage on retry', async () => {
  const q = { ...quote('PayPal'), currency: 'EUR' }
  const bad = await checkout(sql, await member(), q)
  expect(await reconcile(sql, await event(bad, 'paid'))).not.toBe('paid')
  const id = await checkout(sql, await member(), { ...q, key: uuid() })
  const e = await event(id, 'paid', 0, '2026-01-31T12:00Z', uuid(), 1500, 'EUR')
  expect(await reconcile(sql, e)).toBe('awaiting-rate')
  const reversal = await event(id, 'refund', 0, '2026-02-01T10:00Z', uuid(), 1500, 'EUR')
  expect(await reconcile(sql, reversal)).toBe('awaiting-prior-payment')
  await sql`insert into ecb_rates values('2026-01-30',0.95)`
  expect(await reconcile(sql, e)).toBe('paid')
  expect(await reconcile(sql, reversal)).toBe('refund')
  expect(await sql`select from coverage where contract=${id}`).toHaveLength(1)
})

for (const [method, currency] of [
  ['TWINT', 'CHF'],
  ['PayPal', 'CHF'],
  ['PayPal', 'EUR'],
] as const) {
  providerContract(sql, member, {
    label: method,
    currency,
    start: (payer, key, rappen) =>
      checkout(sql, payer, { ...quote(method), key, rappen, currency }),
    receive: ({ order, ...data }) =>
      recordSimulation(sql, { ...data, provider: method, intent: order, currency }),
    process: (id) => reconcile(sql, id),
  })
}

const merchant: Merchant = {
  method: 'PayPal',
  account: 'fixture',
  async verify(raw) {
    if (!raw || typeof raw !== 'object' || !('verified' in raw)) throw Error('Unsigned')
    const data = raw.verified as { occurred: string }
    return { ...data, occurred: new Date(data.occurred).toISOString() }
  },
  async cancel() {
    throw Error('offline')
  },
}
const bound = async (payer: string, key: string, rappen: number) => {
  const id = await checkout(sql, payer, { ...quote('PayPal'), key, rappen })
  await bindOrder(sql, merchant, id, 'provider-' + id)
  return id
}
providerContract(sql, member, {
  label: 'Bound merchant',
  currency: 'CHF',
  start: bound,
  receive: ({ order, ...data }) =>
    receive(sql, merchant, {
      verified: { ...data, agreement: 'provider-' + order, currency: 'CHF' },
    }),
  process: (id) => reconcile(sql, id),
})
test('bound evidence rejects incorrect identity and recovers interrupted stops', async () => {
  const payer = await member(),
    id = await bound(payer, uuid(), 1500)
  const data = {
    agreement: 'provider-' + id,
    externalId: uuid(),
    reference: uuid(),
    kind: 'paid',
    currency: 'CHF',
    amount: 1500,
    period: 0,
    occurred: '2026-12-25T10:00Z',
  }
  await expect(receive(sql, merchant, data)).rejects.toThrow('Unsigned')
  await expect(receive(sql, { ...merchant, account: 'other' }, { verified: data })).rejects.toThrow(
    'Unknown',
  )
  await expect(receive(sql, merchant, { verified: { ...data, intent: id } })).rejects.toThrow()
  await receive(sql, merchant, { verified: data })
  await syncJournal(sql, undefined, id)
  await cancel(sql, payer, id)
  const key = 'stop:' + id
  await expect(requestCancellation(sql, key, undefined, [merchant])).rejects.toThrow('offline')
  const [m] = await sql`select period,state from mandates where contract=${id}`
  expect(m.state).toBe('cancelling')
  const stop = {
    ...data,
    period: m.period,
    occurred: '2026-12-26T10:00Z',
    kind: 'cancelled',
    externalId: key,
    reference: key,
  }
  await expect(
    requestCancellation(sql, key, undefined, [
      { ...merchant, cancel: async () => ({ verified: data }) },
    ]),
  ).rejects.toThrow('Unconfirmed')
  await requestCancellation(sql, key, undefined, [
    {
      ...merchant,
      cancel: async (req) => {
        expect(req.key).toBe(key)
        return { verified: stop }
      },
    },
  ])
  await requestCancellation(sql, key)
  expect(await sql`select state from mandates where contract=${id}`).toMatchObject([
    { state: 'cancelled' },
  ])
})
test('unbooked merchant amount appears in settlement differences', async () => {
  const id = await bound(await member(), uuid(), 1500)
  await receive(sql, merchant, {
    verified: {
      agreement: 'provider-' + id,
      externalId: uuid(),
      reference: uuid(),
      kind: 'paid',
      currency: 'CHF',
      amount: 1600,
      period: 0,
      occurred: '2026-12-25T10:00Z',
    },
  })
  await report(sql)
  const [row] = await sql`select issues from settlement_reports where day='2026-12-25'`
  expect(row.issues).toContainEqual(expect.objectContaining({ intent: id, amount: 1600 }))
})
test('staged checkout and simulated receipts remain closed while bound EUR evidence recovers', async () => {
  const payer = await member()
  const order = await checkout(sql, payer, { ...quote('PayPal'), currency: 'EUR' })
  await sql`insert into ecb_rates values('2026-01-30',0.95) on conflict do nothing`
  const agreement = 'external-' + order
  await bindOrder(sql, merchant, order, agreement)
  await expect(bindOrder(sql, merchant, order, 'changed')).rejects.toThrow('binding')
  const data = {
    agreement,
    externalId: uuid(),
    reference: uuid(),
    kind: 'paid',
    currency: 'EUR',
    amount: 1500,
    period: 0,
    occurred: '2026-01-31T12:00Z',
  }
  const before = process.env.KH_STAGE
  try {
    vi.stubEnv('KH_STAGE', 'staging')
    await expect(checkout(sql, payer, quote())).rejects.toThrow()
    expect(() => recordSimulation(sql, { ...data, provider: 'PayPal', intent: order })).toThrow(
      'unavailable',
    )
    const id = await receive(sql, merchant, { verified: data })
    expect(await reconcile(sql, id)).toBe('paid')
    expect(await sql`select amount,"reportingChf" from ledger where intent=${order}`).toMatchObject(
      [{ amount: 1500, reportingChf: '1425' }],
    )
  } finally {
    vi.stubEnv('KH_STAGE', before)
  }
})
