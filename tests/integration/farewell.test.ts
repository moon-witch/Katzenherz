import { afterAll, expect, test } from 'vitest'
import postgres from 'postgres'
import { local } from '../../ops/local/config'
import { checkout, reconcile, requestCancellation } from '../../src/lib/server/payments/payments'
import { scheduleRenewals } from '../../src/lib/server/payments/renewals'
import { stop } from '../../src/lib/server/animals/farewell'
import { claim, invitation, sendInvitation } from '../../src/lib/server/payments/gifts'
if (!/\/kh_test_[a-f0-9]{32}$/.test(local.DATABASE_URL)) throw Error('Use pnpm integration')
const sql = postgres(local.DATABASE_URL)
afterAll(() => sql.end())
const uuid = () => crypto.randomUUID()
const animal = '00000000-0000-4000-8000-000000000012'
const actor = '00000000-0000-4000-8000-000000000001'
async function member() {
  const id = uuid()
  await sql`insert into users(id,name,email,"emailVerified") values(${id},'Test',${id + '@example.test'},true)`
  return id
}
async function paid(id: string, period = 0) {
  const event = uuid()
  await sql`insert into local_provider_events(id,reference,intent,method,account,currency,amount,kind,period,occurred) select ${event},${uuid()},id,method,'kh-local','CHF',rappen,'paid',${period},now() from payment_orders where id=${id}`
  return reconcile(sql, event)
}
test('G4 private stop, queued deliveries, cancellation outage, replay and late debit', async () => {
  const [a, b, buyer, recipient] = await Promise.all([member(), member(), member(), member()])
  const [{ today }] = await sql`select (now() at time zone 'Europe/Zurich')::date::text today`
  const quote = {
    animal,
    campaign: null,
    locale: 'de',
    method: 'TWINT',
    rappen: 1500,
    consent: true,
  }
  const one = await checkout(sql, a, { ...quote, key: uuid(), method: 'PayPal' })
  const two = await checkout(sql, b, { ...quote, key: uuid() })
  const gift = await checkout(sql, buyer, {
    ...quote,
    key: uuid(),
    rappen: 4500,
    gift: {
      start: today,
      months: 3,
      sender: 'Ada',
      recipient: 'Lea',
      message: '',
      email: recipient + '@example.test',
    },
  })
  for (const id of [one, two, gift]) expect(await paid(id)).toBe('paid')
  const [{ generation }] = await sql`select generation from gifts where contract=${gift}`
  const [post] =
    await sql`insert into supporter_updates(animal,author,content,published) values(${animal},${actor},'{}',now()) returning id`
  await sql`insert into notices(operation,recipient,purpose,target) values(${uuid()},${a},'update',${post.id})`
  await sql`update mandates set due=now()+interval '2 hours' where contract in (${one},${two})`
  await scheduleRenewals(sql, 24)
  // F2 covers accepted and invited donors but excludes drafts and expired arrangements.
  const direct = await member(),
    donor = uuid()
  await sql`insert into direct_donors(id,email,name,language,address,phone,history,member,accepted,delivery) values(${donor},${direct + '@example.test'},'Example','de','','','[]',${direct},now(),'accepted')`
  await sql`insert into direct_sponsorships(donor,animal,amount,starts) values(${donor},${animal},1500,current_date-10)`
  for (const [delivery, expired] of [
    ['sent', false],
    ['sent', true],
    ['draft', false],
  ] as const) {
    const id = uuid()
    await sql`insert into direct_donors(id,email,name,language,address,phone,history,delivery) values(${id},${id + '@example.test'},'Example','de','','','[]',${delivery})`
    await sql`insert into direct_sponsorships(donor,animal,amount,starts,ends) values(${id},${animal},1500,current_date-10,case when ${expired} then current_date-2 end)`
  }
  const record = () => sql.begin((tx) => stop(tx, animal, actor, today, uuid()))
  expect((await Promise.all([record(), record()])).filter(Boolean)).toHaveLength(1)
  expect(
    await sql`select from notices where purpose='renewal' and target in (${one},${two},${gift}) and state='suppressed'`,
  ).toHaveLength(2)
  expect(
    await sql`select from followups where animal=${animal} and contact=${direct + '@example.test'}`,
  ).toHaveLength(1)
  expect(await sql`select from followups where animal=${animal} and kind='direct'`).toHaveLength(2)
  expect((await sql`select direct_access(${direct},${animal},null,now()) ok`)[0].ok).toBe(false)
  expect(
    (await sql`select direct_access(${direct},${animal},now()-interval '1 day',now()) ok`)[0].ok,
  ).toBe(true)
  await expect(checkout(sql, a, { ...quote, key: uuid() })).rejects.toThrow()
  expect(await claim(sql, recipient, gift, invitation(gift, generation))).toBe(false)
  await sendInvitation(sql, 'invite:' + gift + ':' + generation)
  expect(
    await sql`select from gifts where contract=${gift} and delivery='suppressed'`,
  ).toHaveLength(1)
  expect(
    await sql`select from notices where target=${post.id} and state='suppressed'`,
  ).toHaveLength(1)
  expect(await sql`select from followups where animal=${animal}`).toHaveLength(7)
  expect(
    await sql`select from mandates where contract in (${one},${two}) and state='cancelling'`,
  ).toHaveLength(2)
  await expect(requestCancellation(sql, 'stop:' + two, 'TWINT')).rejects.toThrow('unavailable')
  await Promise.all([one, one, two].map((id) => requestCancellation(sql, 'stop:' + id)))
  expect(
    await sql`select from local_provider_events where intent in (${one},${two}) and result='cancelled'`,
  ).toHaveLength(2)
  expect(await paid(one, 1)).toBe('late-or-unexpected')
  expect(
    await sql`select from followups where animal=${animal} and kind like 'case:%'`,
  ).toHaveLength(1)
  const [row] =
    await sql`select farewell_ready(${animal}) ready,may_read_update(${a},u) paid,may_read_update(${buyer},u) stranger from supporter_updates u where id=${post.id}`
  expect(row).toMatchObject({ ready: false, paid: true, stranger: false })
})
