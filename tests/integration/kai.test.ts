import { queueRequest } from '../../src/lib/server/kai/translationQueue'
import { afterAll, expect, test } from 'vitest'
import postgres from 'postgres'
import { local } from '../../ops/local/config'
import { checkout, reconcile } from '../../src/lib/server/payments/payments'
import {
  archive,
  schedule,
  provider,
  withdraw,
  recoverPage,
} from '../../src/lib/server/kai/kaiWork'
if (!/\/kh_test_[a-f0-9]{32}$/.test(local.DATABASE_URL)) throw Error('Use pnpm integration')
const sql = postgres(local.DATABASE_URL)
afterAll(() => sql.end())
const uuid = () => crypto.randomUUID()
const animal = '00000000-0000-4000-8000-000000000011'
const actor = '00000000-0000-4000-8000-000000000001'
async function paid() {
  const user = uuid()
  await sql`insert into users(id,name,email)values(${user},'Test',${user + '@example.test'})`
  const order = await checkout(sql, user, {
    key: uuid(),
    animal,
    method: 'TWINT',
    rappen: 1500,
    campaign: null,
    locale: 'de',
    consent: true,
  })
  await event(order, 'paid')
  return { user, order }
}
async function event(order: string, kind: string) {
  const key = uuid(),
    ref = uuid()
  await sql`insert into local_provider_events(id,reference,intent,method,account,currency,amount,kind,period,occurred)values(${key},${ref},${order},'TWINT','kh-local','CHF',1500,${kind},0,now())`
  expect(await reconcile(sql, key)).toBe(kind)
  return { ref, key }
}
test('first news planner, withdrawal, no replay of media, notices or recipient changes', async () => {
  const { user, order } = await paid()
  const waiting = async () => (await schedule(sql)).find((r) => r.id === animal)?.waiting ?? []
  expect(await waiting()).not.toContain(user + '@example.test')
  await sql`update coverage set starts=now()-interval '35 days' where contract=${order}`
  expect(await waiting()).toContain(user + '@example.test')
  const [post] =
    await sql`insert into supporter_updates(author,animal,recipient,content,photo,published) values(${actor},${animal},${user},'{"story":"Test"}',gen_random_uuid(),now()) returning id,version`
  await sql`insert into notices(operation,recipient,target,purpose)values(${uuid()},${user},${post.id},'update')`
  expect(await waiting()).not.toContain(user + '@example.test')
  await expect(
    sql.begin((tx) => withdraw(tx, user, post.version, 'test', true)),
  ).rejects.toMatchObject({ status: 409 })
  const path = await sql.begin((tx) => withdraw(tx, actor, post.version, 'test', true))
  expect(path).toContain('/entwuerfe/')
  expect(await waiting()).toContain(user + '@example.test')
  const [draft] =
    await sql`select recipient,photo,approval,published from supporter_updates where "correctionOf"=${post.id}`
  expect(draft).toEqual({ recipient: user, photo: null, approval: null, published: null })
  const [notice] = await sql`select state from notices where target=${post.id}`
  expect(notice.state).toBe('suppressed')
  await expect(
    sql.begin((tx) => withdraw(tx, actor, post.version, 'again', true)),
  ).rejects.toMatchObject({ status: 409 })
})
test('unpublished chain is discarded atomically and old releases never resurface after withdrawal', async () => {
  const entry = uuid()
  let previous: string | null = null
  const versions: string[] = []
  for (let i = 0; i < 4; i++) {
    const v = uuid()
    await sql`insert into story_revisions(entry,version,previous,author,content,approval,review,published)values(${entry},${v},${previous},${actor},'{}',gen_random_uuid(),'{}',case when ${i}::int<2 then clock_timestamp() end)`
    previous = v
    versions.push(v)
  }
  await expect(sql.begin((tx) => archive(tx, actor, versions[2]))).rejects.toMatchObject({
    status: 409,
  })
  await sql.begin((tx) => archive(tx, actor, versions[3]))
  expect((await sql`select version from kai_work where id=${entry}`)[0].version).toBe(versions[1])
  await sql`insert into story_revisions(entry,previous,author,content,approval,review)values(${entry},${versions[1]},${actor},'{}',gen_random_uuid(),'{}')`
  await sql.begin((tx) => withdraw(tx, actor, versions[1], 'Test', false))
  expect((await sql`select approval from kai_work where id=${entry}`)[0].approval).toBeNull()
  expect(await sql`select from published_stories where entry=${entry}`).toHaveLength(0)
})
test('recover all page locales into a fresh unapproved head and reject concurrent recovery', async () => {
  const a = uuid(),
    b = uuid()
  await sql`insert into page_revisions(section,author,language,version,previous,base,content,approval,published)values
 ('arbeit',${actor},'en',${a},null,null,'{"de":["Alt"],"en":["Old"]}',gen_random_uuid(),now()-interval '1 day'),
 ('arbeit',${actor},'de',${b},${a},${a},'{"de":["Neu"]}',gen_random_uuid(),now())`
  const restore = () => sql.begin((tx) => recoverPage(tx, actor, a, b))
  const draft = await restore()
  const [row] =
    await sql`select content,approval,published from page_revisions where version=${draft.version}`
  expect(row).toEqual({ content: { de: ['Alt'], en: ['Old'] }, approval: null, published: null })
  await expect(restore()).rejects.toMatchObject({ status: 409 })
  expect((await sql`select version from published_pages where section='arbeit'`)[0].version).toBe(b)
})
test('provider evidence must match, accepted refund can settle only once', async () => {
  const { order } = await paid()
  const { ref, key } = await event(order, 'refund')
  const [item] = await sql`select id from payment_cases where event=${key}`
  const handle = (ticket: string, settle = true) =>
    sql.begin((tx) => provider(tx, actor, item.id, ticket, settle))
  await handle(uuid(), false)
  await expect(handle(uuid(), false)).rejects.toMatchObject({ status: 409 })
  await expect(handle(uuid())).rejects.toMatchObject({ status: 409 })
  await handle(ref)
  await expect(handle(ref)).rejects.toMatchObject({ status: 409 })
  expect(
    (await sql`select outcome,evidence from kai_provider_cases where source=${item.id}`)[0],
  ).toEqual({ outcome: 'refund', evidence: key })
})
test('match a cancellation to its own provider event and prevent a second case using the receipt', async () => {
  const { order } = await paid()
  const other = await paid()
  const first = await event(order, 'cancelled')
  const second = await event(other.order, 'cancelled')
  const handle = (source: string, ref: string, settle = true) =>
    sql.begin((tx) => provider(tx, actor, source, ref, settle))
  await handle(order, uuid(), false)
  await handle(other.order, uuid(), false)
  await expect(handle(order, second.ref)).rejects.toMatchObject({ status: 409 })
  await handle(order, first.ref)
  await expect(handle(other.order, first.ref)).rejects.toMatchObject({ status: 409 })
  await handle(other.order, second.ref)
  expect((await sql`select outcome from kai_provider_cases where source=${order}`)[0].outcome).toBe(
    'cancelled',
  )
})
test('unmatched case needs a corrected accepted posting with the identical reference', async () => {
  const { order } = await paid()
  const ref = (await sql`select reference from ledger where intent=${order} and accepted`)[0]
    .reference
  const id = uuid()
  await sql`insert into local_provider_events(id,reference,intent,method,account,currency,amount,kind,period,occurred)values(${id},${ref},gen_random_uuid(),'TWINT','kh-local','CHF',1500,'paid',0,now())`
  expect(await reconcile(sql, id)).toBe('unmatched')
  const [item] = await sql`select id from payment_cases where event=${id}`
  await sql.begin((tx) => provider(tx, actor, item.id, uuid(), false))
  await sql.begin((tx) => provider(tx, actor, item.id, ref, true))
  expect(
    (await sql`select outcome from kai_provider_cases where source=${item.id}`)[0].outcome,
  ).toBe('matched')
})
test('gift handoff binds the agreed unused balance and consumes its refund receipt once', async () => {
  const { user } = await paid()
  const order = await checkout(sql, user, {
    key: uuid(),
    animal,
    method: 'PayPal',
    rappen: 4500,
    campaign: null,
    locale: 'de',
    consent: true,
    gift: {
      start: '2096-01-01',
      months: 3,
      sender: 'Test',
      recipient: 'Test',
      message: 'Test',
      email: null,
    },
  })
  const post = async (kind: string, amount: number) => {
    const key = uuid(),
      ref = uuid()
    await sql`insert into local_provider_events(id,reference,intent,method,account,currency,amount,kind,period,occurred)values(${key},${ref},${order},'PayPal','kh-local','CHF',${amount},${kind},0,now())`
    expect(await reconcile(sql, key)).toBe(kind)
    return ref
  }
  const charge = await post('paid', 4500)
  await sql`insert into farewells(animal,actor,died)values(${animal},${actor},current_date)`
  const [gift] =
    await sql`insert into followups(animal,contract,kind)values(${animal},${order},'balance') returning id`
  const handoff = (amount: number) =>
    sql.begin((tx) => provider(tx, actor, gift.id, uuid(), false, amount))
  await expect(handoff(4501)).rejects.toMatchObject({ status: 409 })
  await handoff(3000)
  await expect(sql.begin((tx) => provider(tx, actor, gift.id, charge, true))).rejects.toMatchObject(
    { status: 409 },
  )
  const receipt = await post('refund', 3000)
  await sql.begin((tx) => provider(tx, actor, gift.id, receipt, true))
  expect(await sql`select from kai_exceptions where intent=${order}`).toHaveLength(1)
  expect(
    (await sql`select outcome,expected from kai_provider_cases where source=${gift.id}`)[0],
  ).toEqual({ outcome: 'refund', expected: 3000 })
})

test('translation queue preserves supplied text, omits private drafts and rejects stale versions', async () => {
  const entry = uuid()
  const [draft] =
    await sql`insert into story_revisions(entry,author,content)values(${entry},${actor},'{"title":"Test","story":"Testgeschichte","translations":{"en":{"title":"My own title"}}}') returning version`
  const plan = await queueRequest(sql, actor, draft.version)
  const copy = { title: 'Test title', story: 'Test story' }
  const patch = plan.patch({ en: copy, 'de-CH': copy, el: copy })
  expect(patch['en-story']).toBe('Test story')
  expect(patch['en-title']).toBeUndefined()
  await sql.begin((tx) => archive(tx, actor, draft.version))
  await expect(queueRequest(sql, actor, draft.version)).rejects.toMatchObject({ status: 409 })
  const [post] =
    await sql`insert into supporter_updates(author,animal,recipient,content) values(${actor},${animal},${actor},'{"story":"Privat"}') returning version`
  await expect(queueRequest(sql, actor, post.version)).rejects.toMatchObject({ status: 409 })
})

test('campaign history remains readable but ineligible after closure', async () => {
  const id = uuid()
  await sql`insert into campaigns(id,slug,title,purpose,released,open,target,closes) values(${id},${id},'Archiv','Test',now(),true,5000,now())`
  expect((await sql`select status,eligible from kai_work where version=${id}`)[0]).toEqual({
    status: 'closed',
    eligible: false,
  })
})
test('publication metadata survives revised URLs and production requires reviewed revisions', async () => {
  const entry = uuid(),
    version = uuid(),
    next = uuid()
  await sql`insert into story_revisions(entry,version,author,content,approval,review,published)values(${entry},${version},${actor},'{"location":"Rethymno"}',gen_random_uuid(),'{}',now()-interval '1 day')`
  await sql`update story_origin set archived=true,original='2020-05-01',imported=now() where entry=${entry}`
  await sql`insert into story_revisions(entry,version,previous,author,content,approval,review,published)values(${entry},${next},${version},${actor},'{"source":"https://example.test/changed","location":"Revised"}',gen_random_uuid(),'{}',now())`
  expect(
    (await sql`select region,archived,original from published_stories where entry=${entry}`)[0],
  ).toEqual({ region: 'crete', archived: true, original: '2020-05-01' })
  for (const place of ['Kreta', 'Crete', 'Κρήτη', 'Ρέθυμνο'])
    expect((await sql`select story_region(${place}) as code`)[0].code).toBe('crete')
  const prod = postgres(local.DATABASE_URL, {
    connection: { options: '-c kh.publication=production' },
  })
  try {
    expect(await prod`select from published_stories where entry=${entry}`).toHaveLength(0)
    await sql`insert into publication_manifest(kind,entity,revision,approved_by)values('story',${entry},${next},${actor}),('profile',${animal},${next},${actor})`
    expect(await prod`select from published_stories where entry=${entry}`).toHaveLength(1)
    expect((await prod`select public_animal('profile',${animal},${next},true) ok`)[0].ok).toBe(
      false,
    )
  } finally {
    await prod.end()
  }
})

test('planner ranks cats once by longest active wait and respects personal audiences', async () => {
  const oldest = uuid(),
    next = uuid(),
    recent = uuid()
  for (const id of [oldest, next, recent]) {
    await sql`insert into animals(id,name,sex,"locationId",listed)
      select ${id},'Mia','w',"locationId",true from animals where id=${animal}`
  }
  const sponsor = async (cat: string, days: number) => {
    const id = uuid()
    const email = id + '@example.test'
    await sql`insert into users(id,name,email) values(${id},'Test',${email})`
    await sql`insert into direct_donors(id,email,name,language,address,phone,history,member,accepted,delivery)
      values(${id},${email},'Test','de','','','[]',${id},now(),'accepted')`
    await sql`insert into direct_sponsorships(donor,animal,amount,starts)
      values(${id},${cat},1500,current_date-${days}::int)`
    return id
  }
  const first = await sponsor(oldest, 90)
  const second = await sponsor(oldest, 40)
  await sponsor(next, 70)
  const returning = await sponsor(recent, 12)
  const ids = new Set<string>([oldest, next, recent])
  const plan = async () => (await schedule(sql)).filter((row) => ids.has(row.id))
  const post = async (cat: string, days: number, person: string | null = null) =>
    sql`insert into supporter_updates(author,animal,recipient,content,published)
      values(${actor},${cat},${person},'{"story":"Test"}',now()-${days}::int*interval '24 hours')`
  await post(next, 50)
  expect((await plan()).map((row) => row.id)).toEqual([oldest, next])
  await post(oldest, 1, first)
  expect(await plan()).toMatchObject([
    { id: next, days: 50 },
    { id: oldest, total: 2, waiting: [second + '@example.test'] },
  ])
  await post(oldest, 2)
  await post(next, 30)
  expect(await plan()).toMatchObject([{ id: next, days: 30 }])
  await post(next, 29)
  expect(await plan()).toEqual([])
  // A gap restarts the wait. Adjacent periods preserve the original start.
  await sql`insert into direct_past_terms(donor,animal,relationship,starts,ends,amount,actor)
    values(${returning},${recent},gen_random_uuid(),current_date-60,current_date-20,1500,${actor})`
  expect(await plan()).toEqual([])
  await sql`update direct_sponsorships set starts=current_date-19 where donor=${returning}`
  expect(await plan()).toMatchObject([{ id: recent, total: 1 }])
})
