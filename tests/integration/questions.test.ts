import { afterAll, expect, test, vi } from 'vitest'
import type { Cookies } from '@sveltejs/kit'
import { receiveContact } from '../../src/lib/server/supporters/contact'
import { deliver } from '../../src/lib/server/supporters/delivery'
import postgres from 'postgres'
import { local } from '../../ops/local/config'
import {
  resolveAnswer,
  ask,
  history,
  conversations,
} from '../../src/lib/server/supporters/questions'
import { checkout, reconcile } from '../../src/lib/server/payments/payments'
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
  const post = uuid(),
    notice = uuid()
  await sql`insert into supporter_updates(id,animal,author,content,published) values(${post},${animal},'00000000-0000-4000-8000-000000000001','{"story":"Test","translations":{}}',now()-interval '2 days')`
  expect(
    await sql`select from supporter_updates s where id=${post} and may_read_update(${user},s)`,
  ).toHaveLength(1)
  await sql`insert into notices(id,operation,recipient,purpose,target) values(${notice},${'update:' + post},${user},'update',${post})`
  await deliver(sql, 'notice:' + notice)
  expect(await sql`select from notices where id=${notice} and state='suppressed'`).toHaveLength(1)
  await sql`update questions set closed=now(),"closedBy"='00000000-0000-4000-8000-000000000001' where id=${key}`
  await expect(ask(sql, user, animal, 'de', key, uuid(), 'Test')).rejects.toMatchObject({
    status: 409,
  })
  await expect(
    sql`insert into question_messages(id,question,author,answer,body) values(${uuid()},${key},${user},false,'Test')`,
  ).rejects.toThrow('Cannot append')
})

const smtp = vi.hoisted(() => vi.fn())
vi.mock('nodemailer', () => ({ createTransport: () => ({ sendMail: smtp }) }))
test('S3 verifies the recipient and settings again and records SMTP failures without replay', async () => {
  const { user } = await sponsor(),
    other = await sponsor()
  const thread = await ask(sql, user, animal, 'el', null, uuid(), 'Test')
  async function dispatch(recipient: string, expected: string) {
    const target = uuid(),
      notice = uuid()
    await sql`insert into question_messages(id,question,author,answer,body) values(${target},${thread},'00000000-0000-4000-8000-000000000001',true,'Test')`
    await sql`insert into notices(id,operation,recipient,purpose,target) values(${notice},${'answer:' + target},${recipient},'answer',${target})`
    await deliver(sql, 'notice:' + notice)
    await deliver(sql, 'notice:' + notice)
    const [row] = await sql`select state from notices where id=${notice}`
    expect(row.state).toBe(expected)
    const entries =
      await sql`select state from editorial_dispatch where notice=${notice} order by at`
    expect(entries.map((e) => e.state)).toEqual(
      expected === 'suppressed' ? ['queued', expected] : ['queued', 'sending', expected],
    )
    await expect(sql`update notices set state='queued' where id=${notice}`).rejects.toThrow(
      'Invalid editorial delivery',
    )
    await expect(sql`delete from editorial_dispatch where notice=${notice}`).rejects.toThrow(
      'Immutable editorial delivery',
    )
  }
  await dispatch(other.user, 'suppressed')
  smtp
    .mockRejectedValueOnce(Object.assign(new Error('Rejected'), { responseCode: 550 }))
    .mockRejectedValueOnce(new Error('Disconnected'))
  await dispatch(user, 'failed')
  await dispatch(user, 'uncertain')
  await sql`insert into preferences(member,locale,answers) values(${user},'el',false)`
  await dispatch(user, 'suppressed')
  expect(smtp).toHaveBeenCalledTimes(2)
  expect(smtp).toHaveBeenCalledWith(
    expect.objectContaining({ subject: 'Νέα απάντηση στον λογαριασμό σας' }),
  )
  await sql`update preferences set answers=true where member=${user}`
  smtp.mockResolvedValueOnce({ accepted: ['local'] })
  await dispatch(user, 'accepted')
  expect(smtp).toHaveBeenCalledTimes(3)
  expect(
    await sql`select from notices where recipient=${user} and purpose='answer' and state='suppressed'`,
  ).toHaveLength(1)
  const [receipt] =
    await sql`select state from notices where recipient=${user} and purpose='receipt'`
  expect(receipt.state).toBe('queued')
})

test('only the owner can resolve the current team answer without adding mail or messages', async () => {
  const { user } = await sponsor()
  const thread = await ask(sql, user, animal, 'de', null, uuid(), 'Wie geht es ihr?')
  expect(await resolveAnswer(sql, user, animal, thread, thread)).toBe(false)
  async function answer() {
    const key = uuid()
    await sql`insert into question_messages(id,question,author,answer,body) values(${key},${thread},'00000000-0000-4000-8000-000000000001',true,'Gut!')`
    return key
  }
  const first = await answer()
  expect(await resolveAnswer(sql, uuid(), animal, thread, first)).toBe(false)
  expect(await resolveAnswer(sql, user, null, thread, first)).toBe(false)
  await ask(sql, user, animal, 'de', thread, uuid(), 'Und heute?')
  const second = await answer()
  expect(await resolveAnswer(sql, user, animal, thread, first)).toBe(false)
  expect(await resolveAnswer(sql, user, animal, thread, second)).toBe(true)
  expect(await resolveAnswer(sql, user, animal, thread, second)).toBe(false)
  expect(await history(sql, user, animal, thread)).toHaveLength(4)
  expect(await sql`select from notices where target=${second}`).toHaveLength(0)
  await expect(ask(sql, user, animal, 'de', thread, uuid(), 'Test')).rejects.toMatchObject({
    status: 409,
  })
})

test('Certificate enquiries require a matching verified member and the certificate topic', async () => {
  const user = uuid()
  const email = user + '@example.test'
  await sql`insert into users(id,name,email,"emailVerified") values(${user},'Test',${email},false)`
  const cookies = { get: () => undefined } as unknown as Cookies
  const notify = vi.fn(async () => {})
  const send = (member: string, topic = '5', message = 'Bitte nachsehen') =>
    receiveContact(
      sql,
      cookies,
      member,
      { email, topic, message, certificateYear: 2023 },
      'de',
      notify,
    )
  expect(await send(user)).toBeNull()
  await sql`update users set "emailVerified"=true where id=${user}`
  expect(await send(uuid())).toBeNull()
  await expect(send(user, '1')).rejects.toMatchObject({ code: '23514' })
  notify.mockClear()
  const [thread, again] = await Promise.all([send(user), send(user)])
  expect(thread).toBeTruthy()
  expect(again).toBe(thread)
  expect(notify).toHaveBeenCalledTimes(1)
  expect(await send(user, '5', 'Neue Adresse')).toBe(thread)
  expect(await sql`select id from question_messages where question=${thread!}`).toHaveLength(2)
  expect(await sql`select id, "certificateYear" from questions where asker=${user}`).toEqual([
    { id: thread, certificateYear: 2023 },
  ])
  const answer = uuid()
  await sql`insert into question_messages(id,question,author,answer,body) values(${answer},${thread!},'00000000-0000-4000-8000-000000000001',true,'Danke')`
  expect(await resolveAnswer(sql, user, null, thread!, answer)).toBe(true)
  expect(await send(user)).not.toBe(thread)
})
