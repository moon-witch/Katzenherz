import { receivedGifts } from '../../src/lib/server/payments/received'
import { afterAll, expect, test } from 'vitest'
import postgres from 'postgres'
import { local } from '../../ops/local/config'
import {
  checkout,
  reconcile,
  cancel,
  requestCancellation,
} from '../../src/lib/server/payments/payments'
import { claim, replace, invitation, sendInvitation } from '../../src/lib/server/payments/gifts'
if (!/\/kh_test_[a-f0-9]{32}$/.test(local.DATABASE_URL)) throw Error('Use pnpm integration')
const sql = postgres(local.DATABASE_URL)
afterAll(() => sql.end())
const uuid = () => crypto.randomUUID()
const animal = '00000000-0000-4000-8000-000000000010'
async function member() {
  const id = uuid()
  await sql`insert into users(id,name,email,"emailVerified") values(${id},'Test',${id + '@example.test'},true)`
  return id
}
async function purchase(
  start: string,
  months: number,
  email: string | null = null,
  currency = 'CHF',
) {
  const buyer = await member()
  const q = {
    key: uuid(),
    animal,
    currency,
    method: months === 6 ? 'PayPal' : 'TWINT',
    locale: 'de',
    rappen: months * 1500,
    campaign: null,
    consent: true,
    gift: { start, months, sender: 'Lea', recipient: 'Μία', message: 'Für dich', email },
  }
  await expect(checkout(sql, null, q)).rejects.toThrow()
  await expect(checkout(sql, buyer, { ...q, rappen: q.rappen - 1 })).rejects.toThrow()
  const id = await checkout(sql, buyer, q)
  expect(await checkout(sql, buyer, q)).toBe(id)
  await expect(
    checkout(sql, buyer, { ...q, gift: { ...q.gift, design: 'formal' } }),
  ).rejects.toThrow()
  await expect(
    checkout(sql, buyer, { ...q, key: uuid(), gift: { ...q.gift, design: 'unknown' } }),
  ).rejects.toThrow()
  expect(await sql`select design from gifts where contract=${id}`).toMatchObject([
    { design: 'cute' },
  ])
  const event = uuid()
  await sql`insert into local_provider_events(id,reference,intent,method,account,currency,amount,kind,period,occurred) values(${event},${uuid()},${id},${q.method},'kh-local',${currency},${q.rappen},'paid',0,now())`
  await Promise.all([reconcile(sql, event), reconcile(sql, event)])
  const [row] = await sql`select generation,"endDay"::text as last from gifts where contract=${id}`
  expect(await sql`select from mandates where contract=${id}`).toHaveLength(0)
  expect(await sql`select from ledger where intent=${id}`).toHaveLength(1)
  return {
    buyer,
    id,
    token: invitation(id, row.generation),
    generation: row.generation,
    last: row.last,
  }
}
test('G1 G2 G3 leap-day, replacement, racing claims and Zurich expiry', async () => {
  const { buyer, id, token, generation, last } = await purchase('2096-02-29', 12)
  expect(last).toBe('2097-02-28')
  const a = await member(),
    b = await member()
  expect(await replace(sql, b, id, generation)).toBe(false)
  expect(await replace(sql, buyer, id, generation)).toBe(true)
  expect(await claim(sql, a, id, token)).toBe(false)
  const [gift] = await sql`select generation from gifts where contract=${id}`
  const fresh = invitation(id, gift.generation)
  const result = await Promise.all([claim(sql, a, id, fresh), claim(sql, b, id, fresh)])
  expect(result.filter(Boolean)).toHaveLength(1)
  expect(await replace(sql, buyer, id, gift.generation)).toBe(false)
  const winner = result[0] ? a : b
  const link = async (instant = '2097-02-27T23:00Z') =>
    (await receivedGifts(sql, winner, instant))[0].continuation
  expect(await link('2097-02-27T22:59Z')).toBeNull()
  expect(await link()).toBe('/patenschaft/' + animal)
  await sql`update animals set available=false where id=${animal}`
  try {
    expect(await link()).toBeNull()
  } finally {
    await sql`update animals set available=true where id=${animal}`
  }
  const pending = await checkout(sql, winner, {
    key: uuid(),
    animal,
    method: 'TWINT',
    rappen: 1500,
    campaign: null,
    locale: 'de',
    consent: true,
  })
  expect(await link()).toBe('/beitrag/' + pending)
  const [row] = await sql`select has_access(${winner},${animal},null,'2096-02-28T22:59Z') early,
 has_access(${winner},${animal},null,'2096-02-28T23:00Z') active,
 has_access(${buyer},${animal},null,'2096-03-01') buyer,
 has_access(${winner},${animal},null,'2097-02-27T23:00Z') expired,
 has_access(${winner},${animal},'2096-06-01','2097-03-01') history,
 has_access(${winner},${animal},'2097-02-27T23:00Z','2097-03-01') later`
  expect(row).toMatchObject({
    early: false,
    active: true,
    buyer: false,
    expired: false,
    history: true,
    later: false,
  })
  expect(await sql`select from jobs where operation like ${'invite:' + id + '%'}`).toHaveLength(0)
})
test('G1 scheduled once and bound to verified recipient, claim preserves dates', async () => {
  const user = await member()
  const [{ today }] = await sql`select (now() at time zone 'Europe/Zurich')::date::text today`
  const { id, generation, token, last } = await purchase(today, 6, user + '@example.test')
  const key = 'invite:' + id + ':' + generation
  const [job] = await sql`select due<=now() as ready from jobs where operation=${key}`
  expect(job.ready).toBe(true)
  await sendInvitation(sql, key)
  await sendInvitation(sql, key)
  const [gift] = await sql`select delivery from gifts where contract=${id}`
  expect(gift.delivery).toBe('accepted')
  const mail = await fetch(
    'http://127.0.0.1:58025/api/v1/search?query=' +
      encodeURIComponent('to:' + user + '@example.test'),
  )
  expect((await mail.json()).messages).toHaveLength(1)
  expect(await claim(sql, await member(), id, token)).toBe(false)
  expect(await claim(sql, user, id, token)).toBe(true)
  const [after] = await sql`select "endDay"::text as last from gifts where contract=${id}`
  expect(after.last).toBe(last)
  const future = await purchase('2096-08-31', 3, user + '@example.test')
  expect(future.last).toBe('2096-11-30')
  const [queued] =
    await sql`select due='2096-08-30T22:00Z' as scheduled from jobs where operation=${'invite:' + future.id + ':' + future.generation}`
  expect(queued.scheduled).toBe(true)
})
test('G2 late redemption uses the original end and expired invitations fail', async () => {
  const recipient = await member()
  for (const days of [10, 150]) {
    const g = await purchase('2096-08-31', 3)
    const [term] =
      await sql`update gifts set "startDay"=current_date-${days}::int,"endDay"=(current_date-${days}::int+interval '3 months')::date where contract=${g.id} returning "endDay"::text as last`
    expect(await claim(sql, recipient, g.id, g.token)).toBe(days === 10)
    const [after] = await sql`select "endDay"::text as last from gifts where contract=${g.id}`
    expect(after.last).toBe(term.last)
  }
})

test('S5 mixed intervals retain the union of paid posts and exclude unpaid gaps', async () => {
  const owner = await member()
  const { buyer, id, token } = await purchase('2096-03-01', 3)
  expect(await claim(sql, owner, id, token)).toBe(true)
  const access = async (instant: string, published: string | null = null, person = owner) => {
    const [row] = await sql`select has_access(${person},${animal},${published},${instant}) ok`
    return row.ok
  }
  for (const start of ['2096-02-15T12:00Z', '2096-07-01T10:00Z']) {
    // Seed two non-overlapping future periods without restarting during the first paid term.
    const [{ id: contract }] =
      await sql`insert into payment_orders(request,payer,animal,method,rappen,locale) values(gen_random_uuid(),${owner},${animal},'PayPal',1500,'de') returning id`
    const event = uuid()
    await sql`insert into local_provider_events(id,reference,intent,method,account,currency,amount,kind,period,occurred) values(${event},${uuid()},${contract},'PayPal','kh-local','CHF',1500,'paid',0,${start})`
    await reconcile(sql, event)
    await cancel(sql, owner, contract)
    await requestCancellation(sql, 'stop:' + contract)
  }
  const before = '2096-02-15T11:59:59Z'
  for (const instant of [
    '2096-02-15T12:00Z',
    '2096-03-05',
    '2096-05-31T21:59:59Z',
    '2096-07-01T10:00Z',
  ]) {
    expect(await access(instant, before)).toBe(true)
    expect(await access(instant, null, buyer)).toBe(false)
  }
  for (const instant of [before, '2096-05-31T22:00Z', '2096-08-01T10:00Z'])
    expect(await access(instant)).toBe(false)
  for (const [post, ok] of [
    [before, false],
    ['2096-02-15T12:00Z', true],
    ['2096-03-05', true],
    ['2096-05-31T21:59:59Z', true],
    ['2096-05-31T22:00Z', false],
    ['2096-07-01T10:00Z', true],
    ['2096-08-01T10:00Z', false],
  ] as const)
    expect(await access('2096-09-01', post)).toBe(ok)
})

test('EUR gift is a one-off six-month payment recorded in both currencies', async () => {
  await sql`insert into ecb_rates values((now() at time zone 'Europe/Zurich')::date-1,0.93) on conflict do nothing`
  const { id } = await purchase('2096-08-31', 6, null, 'EUR')
  const [entry] =
    await sql`select currency,amount,"reportingChf"=round(9000*rate) converted from ledger join ecb_rates on day="rateDay" where intent=${id}`
  expect(entry).toMatchObject({ currency: 'EUR', amount: 9000, converted: true })
})
