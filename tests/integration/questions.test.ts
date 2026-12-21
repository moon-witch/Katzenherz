import { afterAll, expect, test } from 'vitest'
import postgres from 'postgres'
import { local } from '../../ops/local'
import { ask, history, conversations } from '../../src/lib/server/questions'
import { checkout, reconcile } from '../../src/lib/server/payments'
if (!/\/kh_test_[a-f0-9]{32}$/.test(local.DATABASE_URL)) throw Error('Use pnpm integration')
const sql = postgres(local.DATABASE_URL)
afterAll(() => sql.end())
const uuid = () => crypto.randomUUID()
const animal = '00000000-0000-4000-8000-000000000010'
async function sponsor() {
  const user = uuid()
  await sql`insert into users(id,name,email,"emailVerified") values(${user},'Test',${user + '@example.test'},true)`
  const order = await checkout(sql, user, {
    key: uuid(),
    animal,
    method: 'TWINT',
    rappen: 1500,
    campaign: null,
    locale: 'de',
    consent: true,
  })
  await expect(ask(sql, user, animal, 'de', null, uuid(), 'Test')).rejects.toMatchObject({
    status: 404,
  })
  const event = uuid()
  await sql`insert into local_provider_events(id,reference,intent,method,account,currency,amount,kind,period,occurred) values(${event},${uuid()},${order},'TWINT','kh-local','CHF',1500,'paid',0,now())`
  await reconcile(sql, event)
  return { user, order }
}
test('S2 replay, same-cat isolation, expired owner history and read-only closure', async () => {
  const { user, order } = await sponsor(),
    other = await sponsor()
  const key = uuid()
  const send = () => ask(sql, user, animal, 'de', null, key, 'Wo schläft Luna?')
  expect(await Promise.all([send(), send()])).toEqual([key, key])
  expect(await history(sql, user, animal, key)).toHaveLength(1)
  expect(await conversations(sql, other.user)).toHaveLength(0)
  await expect(history(sql, other.user, animal, key)).rejects.toMatchObject({ status: 404 })
  await expect(ask(sql, other.user, animal, 'de', key, uuid(), 'Test')).rejects.toMatchObject({
    status: 404,
  })
  await expect(ask(sql, user, uuid(), 'de', key, uuid(), 'Test')).rejects.toMatchObject({
    status: 404,
  })
  await sql`update coverage set starts=now()-interval '31 days',ends=now()-interval '1 second' where contract=${order}`
  await expect(ask(sql, user, animal, 'de', null, uuid(), 'Test')).rejects.toMatchObject({
    status: 404,
  })
  expect(await history(sql, user, animal, key)).toHaveLength(1)
  await sql`update questions set closed=now(),"closedBy"='00000000-0000-4000-8000-000000000001' where id=${key}`
  await expect(ask(sql, user, animal, 'de', key, uuid(), 'Test')).rejects.toMatchObject({
    status: 409,
  })
  await expect(
    sql`insert into question_messages(id,question,author,answer,body) values(${uuid()},${key},${user},false,'Test')`,
  ).rejects.toThrow('Cannot append')
})
