import { afterAll, test, expect } from 'vitest'
import postgres from 'postgres'
import { local } from '../../ops/local/config'
if (!/\/kh_test_[a-f0-9]{32}$/.test(local.DATABASE_URL)) throw Error('Use pnpm integration')
const sql = postgres(local.DATABASE_URL)
afterAll(() => sql.end())
const uuid = () => crypto.randomUUID()
const animal = '00000000-0000-4000-8000-000000000010'
const actor = '00000000-0000-4000-8000-000000000001'
import { annualArchive } from '../../src/lib/server/supporters/archive'
import { vi } from 'vitest'
import { annualReview, approveAnnual, deliverAnnual } from '../../src/lib/server/supporters/annual'
const sendMail = vi.fn().mockResolvedValue({ accepted: ['ok'] })
vi.mock('nodemailer', () => ({ createTransport: () => ({ sendMail }) }))
test('year end review requires verified identity, credits the buyer, nets refunds and holds changed evidence', async () => {
  const member = uuid(),
    email = member + '@example.test'
  await sql`insert into users(id,name,email,"emailVerified")values(${member},'Member',${email},true)`
  await sql`insert into direct_donors(email,name,language,address,phone,history,member,accepted,delivery) values(${email},'Original','de','','','[{"date":"2018-01-01","amount":1000,"purpose":"Cat"}]',${member},now(),'accepted')`
  async function order(gift = false) {
    const [o] =
      await sql`insert into payment_orders(request,payer,animal,method,rappen,locale,"receiptEmail")values(gen_random_uuid(),${gift ? member : null},${gift ? animal : null},'TWINT',${gift ? 4500 : 1000},'de',${gift ? null : email}) returning id`
    if (gift)
      await sql`insert into gifts(contract,"startDay","endDay",months,sender,recipient,message,email)values(${o.id},'2018-01-01','2018-04-01',3,'Buyer','Friend','','friend@example.test')`
    return o.id
  }
  async function book(id: string, amount: number, date: string) {
    const event = uuid(),
      ref = uuid()
    await sql`insert into local_provider_events(id,reference,intent,method,account,currency,amount,kind,period,occurred)values(${event},${ref},${id},'TWINT','kh-local','CHF',${Math.abs(amount)},${amount > 0 ? 'paid' : 'refund'},0,${date})`
    await sql`insert into ledger(event,reference,intent,period,amount,currency,accepted)values(${event},${ref},${id},0,${amount},'CHF',true)`
  }
  const gift = await order(true),
    guest = await order()
  await book(gift, 4500, '2017-12-31T23:30Z')
  await book(guest, 1000, '2018-01-01T01:00Z')
  await book(guest, -500, '2018-02-01T01:00Z')
  const review = async (year = 2018) =>
    (await annualReview(sql, year)).find((r) => r.email === email)!
  const row = await review()
  expect(row).toMatchObject({ total: 6000, guest: true, duplicate: true, flags: [], state: null })
  expect(row.items.find((i) => i.kind === 'Geschenk')?.payer).toBe(member)
  const f = new FormData()
  for (const [k, v] of Object.entries({ evidence: row.evidence, name: 'Member', approve: 'yes' }))
    f.set(k, v)
  const approve = () => sql.begin((tx) => approveAnnual(tx, actor, 2018, f))
  expect(await approve()).toBe(false)
  f.set('identity', 'yes')
  expect(await approve()).toBe(false)
  f.set('unique', 'yes')
  expect(await approve()).toBe(true)
  expect(await approve()).toBe(false)
  await book(guest, -100, '2018-03-01T01:00Z')
  await deliverAnnual(sql, 'statement:' + (await review()).previous)
  expect(sendMail).not.toHaveBeenCalled()
  f.set('correction', 'yes')
  f.set('evidence', (await review()).evidence)
  expect(await approve()).toBe(true)
  const op = 'statement:' + (await review()).previous
  await deliverAnnual(sql, op)
  await deliverAnnual(sql, op)
  expect(sendMail).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ to: email, text: expect.stringContaining('CHF 59.00') }),
  )
  const [issued] = await annualArchive(sql, member, 2018)
  expect(issued).toMatchObject({ amount: '5900', corrected: true, year: 2018 })
  expect(issued.id).toBe(op.slice('statement:'.length))
  expect(await annualArchive(sql, uuid())).toHaveLength(0)
  await sql`update users set email=${uuid() + '@example.test'} where id=${member}`
  expect((await annualArchive(sql, member, 2018))[0].id).toBe(issued.id)
  await sql`update users set email=${email} where id=${member}`
  await book(gift, -500, '2018-12-31T23:30Z')
  for (const year of [2018, 2019])
    expect((await review(year)).flags).toContain('Jahresübergreifende Rückzahlung')
})
