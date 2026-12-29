import { contributions } from '../../src/lib/server/supporters/impact'
import { afterAll, test, expect } from 'vitest'
import postgres from 'postgres'
import { local } from '../../ops/local/config'
import { maintain } from '../../src/lib/server/supporters/maintenance'
import { checkout, reconcile } from '../../src/lib/server/payments/payments'
if (!/\/kh_test_[a-f0-9]{32}$/.test(local.DATABASE_URL)) throw Error('Use pnpm integration')
const sql = postgres(local.DATABASE_URL)
afterAll(() => sql.end())
const uuid = () => crypto.randomUUID()
const animal = '00000000-0000-4000-8000-000000000010'
const actor = '00000000-0000-4000-8000-000000000001'
test('F8 corrections, transfer identity, gap and confirmed switch retain the old term', async () => {
  const member = uuid(),
    email = member + '@example.test'
  await sql`insert into users(id,name,email,"emailVerified")values(${member},'Member',${email},true)`
  const [d] =
    await sql`insert into direct_donors(email,name,language,address,phone,history,member,accepted,delivery) values(${email},'Original','de','','','[{"date":"2021-01-01","amount":1000,"purpose":"Cat"}]',${member},now(),'accepted') returning id,version`
  await sql`insert into direct_sponsorships(donor,animal,amount,starts)values(${d.id},${animal},1500,'2021-01-01')`
  async function change(values: Record<string, string>, old?: string) {
    const form = new FormData()
    for (const [k, v] of Object.entries(values)) form.set(k, v)
    const [row] = await sql`select version from direct_donors where id=${d.id}`
    return sql.begin((tx) => maintain(tx, actor, old ?? row.version, form))
  }
  expect(await change({ op: 'contact', name: 'Updated', email: 'other@example.test' })).toBe(true)
  expect((await sql`select email,name from direct_donors where id=${d.id}`)[0]).toMatchObject({
    name: 'Updated',
    email,
  })
  expect(await change({ op: 'pause', animal, date: '2021-03-31' }, d.version)).toBe(false)
  expect(await change({ op: 'pause', animal, date: '2021-03-31' })).toBe(true)
  expect(await change({ op: 'term', animal, date: '2021-07-01', value: '25' })).toBe(true)
  const [check] =
    await sql`select direct_access(${member},${animal},null,'2021-05-01') gap,direct_access(${member},${animal},'2021-03-02','2021-05-01') history`
  expect(check).toMatchObject({ gap: false, history: true })
  const [entry] = await sql`select id from current_transfers where donor=${d.id}`
  const correction = { op: 'transfer', entry: entry.id, date: '2021-02-02', value: '18.50' }
  expect(await change(correction)).toBe(true)
  expect(await change(correction)).toBe(false)
  const payment = { op: 'transfer', value: '13', date: '2022-01-02', reference: uuid() }
  expect(await change(payment)).toBe(true)
  expect(await change(payment)).toBe(false)
  expect(
    (await sql`select sum(amount)::int total from current_transfers where donor=${d.id}`)[0].total,
  ).toBe(3150)
  const id = await checkout(sql, member, {
    animal,
    key: uuid(),
    rappen: 2500,
    method: 'TWINT',
    locale: 'de',
    campaign: null,
    consent: true,
    transfer: true,
  })
  expect(await change({ op: 'pause', animal, date: '2022-01-01' })).toBe(false)
  const event = uuid()
  await sql`insert into local_provider_events(id,reference,intent,method,account,currency,amount,kind,period,occurred)values(${event},${uuid()},${id},'TWINT','kh-local','CHF',2500,'paid',0,now())`
  expect(await reconcile(sql, event)).toBe('paid')
  expect(await sql`select from direct_past_terms where donor=${d.id} and amount=1500`).toHaveLength(
    1,
  )
  const combined = await contributions(sql, member, null, null, false, 'de', true)
  expect(combined.total).toBe(5650)
  expect(combined.payments.map((r) => r.amount)).toEqual([2500, 1300, 1850])
  expect(
    (
      await contributions(
        sql,
        member,
        { from: '2021-02-02', to: '2021-02-02' },
        null,
        false,
        'de',
        true,
      )
    ).total,
  ).toBe(1850)
  expect((await contributions(sql, member)).total).toBe(2500)
  expect(await sql`select from open_sponsorships where payer=${member}`).toHaveLength(1)
})
test('normalized transfer history is scoped and bounded', async () => {
  const { memberRecord } = await import('../../src/lib/server/supporters/direct')
  const id = uuid(),
    email = id + '@example.test'
  await sql`insert into users(id,name,email,"emailVerified")values(${id},'Member',${email},true)`
  await sql`insert into direct_donors(email,name,language,address,phone,history,member,accepted,delivery) values(${email},'Original','de','','',(select jsonb_agg(jsonb_build_object('date','2021-01-01','amount',i,'purpose','Gift')) from generate_series(1,40)i),${id},now(),'accepted')`
  const part = await contributions(sql, id, null, null, false, 'de', true)
  expect(part.total).toBe(820)
  expect(part.next).toBeTruthy()
  const rest = await contributions(sql, id, null, part.next, false, 'de', true)
  expect(rest.payments).toHaveLength(15)
  expect(new Set([...part.payments, ...rest.payments].map((p) => p.entry)).size).toBe(40)
  const first = await memberRecord(sql, id)
  if (!first || first.pending || !first.next) throw Error('missing transfer page')
  const last = await memberRecord(sql, id, first.next)
  if (!last || last.pending) throw Error('missing transfer page')
  expect(last.next).toBeNull()
  expect(first.history).toHaveLength(25)
  expect([...first.history, ...last.history].reduce((n, r) => n + r.amount, 0)).toBe(820)
})

test('a linked donor can add a distinct manual sponsorship once, without a new charge', async () => {
  const member = uuid(),
    email = member + '@example.test'
  await sql`insert into users(id,name,email,"emailVerified")values(${member},'Member',${email},true)`
  const [row] =
    await sql`insert into direct_donors(email,name,language,address,phone,history,member,accepted,delivery) values(${email},'Member','de','','','[]',${member},now(),'accepted') returning id,version`
  const form = new FormData()
  for (const [key, value] of Object.entries({
    op: 'assign',
    animal,
    date: '2025-01-01',
    value: '25',
  }))
    form.set(key, value)
  const apply = (version: string) => sql.begin((tx) => maintain(tx, actor, version, form))
  expect(await apply(row.version)).toBe(true)
  expect(await apply(row.version)).toBe(false)
  const [current] = await sql`select version from direct_donors where id=${row.id}`
  expect(await apply(current.version)).toBe(false)
  expect(await sql`select amount from direct_sponsorships where donor=${row.id}`).toMatchObject([
    { amount: 2500 },
  ])
  expect(await sql`select from payment_orders where payer=${member}`).toHaveLength(0)
})
