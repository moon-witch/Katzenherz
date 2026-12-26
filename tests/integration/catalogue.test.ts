import { test, expect, afterAll } from 'vitest'
import { drizzle } from 'drizzle-orm/postgres-js'
import { local } from '../../ops/local/config'
import { browseIndex, catalogue } from '../../src/lib/server/catalogue'
import { offers } from '../../src/lib/server/payments/giving'
if (!/\/kh_test_[a-f0-9]{32}$/.test(local.DATABASE_URL)) throw Error('Use pnpm integration')
const db = drizzle(local.DATABASE_URL)
const sql = db.$client
afterAll(() => sql.end())
const locals = {
  db,
  fixtures: true,
  locale: 'de',
  member: crypto.randomUUID(),
} as unknown as App.Locals
test('real catalogue query matches index across birthday boundaries, ties, facets and checkout visibility', async () => {
  const ids = Array.from({ length: 28 }, () => crypto.randomUUID()).sort()
  for (const [i, id] of ids.entries()) {
    await sql`insert into animals(id,name,sex,needs,birth,"locationId",listed,available)
 select ${id},'Mélia test','w','{care}',case when ${i}::int=27 then null else ((now() at time zone 'Europe/Zurich')::date-interval '6 years')::date+case when ${i}::int=26 then 0 else 1 end end,id,true,true from locations where name='Athen'`
    await sql`insert into profiles("animalId",author,story,"publishedAt",current)select ${id},"userId",'Test',now(),true from staff where active`
  }
  for (const order of ['old', 'young', 'az', 'za']) {
    const filters = { q: 'Mélia test', order }
    const index = await browseIndex(locals, filters)
    const rows = [
      ...(await catalogue(locals, { filters, limit: 24 })),
      ...(await catalogue(locals, { filters, offset: 24, limit: 24 })),
    ]
    expect(rows.map((r) => r.id)).toEqual(index.map((r) => r.id))
    expect(rows.map((r) => r.id)).toEqual(
      order === 'old' ? [ids[26], ...ids.slice(0, 26), ids[27]] : ids,
    )
  }
  const filters = { q: 'mélia', sex: 'w', need: 'care', age: 'young', location: 'ATHEN' }
  expect(await catalogue(locals, { filters })).toHaveLength(26)
  expect(
    await catalogue(locals, { filters: { ...filters, age: 'unknown', sex: 'm' } }),
  ).toHaveLength(0)
  const { albumBatch } = await import('../../src/lib/server/album')
  const search = { q: 'Mélia' }
  const first = await albumBatch(locals, search, 0, 1)
  const second = await albumBatch(locals, search, 1, 2, first.continuation)
  expect([...first.cats, ...second.cats].map((c) => c.id)).toEqual(ids)
  const lookup = (animalId: string) =>
    offers({
      locals,
      params: { animalId },
      url: new URL('http://localhost/patenschaft/' + animalId),
    })
  expect((await lookup(ids[0])).cat?.id).toBe(ids[0])
  await sql`update animals set listed=false where id=${ids[0]}`
  await expect(albumBatch(locals, search, 1, 2, first.continuation)).rejects.toMatchObject({
    status: 409,
  })
  const refreshed = await albumBatch(locals, search, 0, 2)
  expect(refreshed.cats.map((c) => c.id)).toEqual(ids.slice(1))
  await sql`update animals set name='Mélia A' where id=${ids[27]}`
  await expect(albumBatch(locals, search, 1, 2, refreshed.continuation)).rejects.toMatchObject({
    status: 409,
  })
  await sql`update animals set available=false where id=${ids[1]}`
  for (const id of [ids[0], ids[1], 'invalid'])
    await expect(lookup(id)).rejects.toMatchObject({ status: 404 })
})
test('curated cards follow the animal across a rename and new cover, with language fallback', async () => {
  const id = crypto.randomUUID(),
    duplicate = crypto.randomUUID()
  for (const key of [id, duplicate]) {
    await sql`insert into animals(id,name,sex,"locationId",listed,available)select ${key},'Pirate','m',id,true,true from locations where name='Athen'`
    await sql`insert into profiles("animalId",author,story,"publishedAt",current)select ${key},"userId",'Another story',now(),true from staff where active`
  }
  await sql`insert into curated_cards(animal,locale,summary,lead,alternate)values(${id},'de','Kurz','Hallo {name}','bandito')`
  const card = async (key: string) => (await catalogue({ ...locals, locale: 'en' }, { id: key }))[0]
  expect(await card(duplicate)).toMatchObject({ alternate: null, summary: null })
  await sql`update animals set name='Milo' where id=${id}`
  const cover = crypto.randomUUID()
  await sql`update profiles set current=false where "animalId"=${id}`
  await sql`insert into profiles("animalId",author,story,photo,"publishedAt",current)select ${id},"userId",'New story',${cover},now(),true from staff where active`
  expect(await card(id)).toMatchObject({
    lead: 'Hallo Milo',
    alternate: 'bandito',
    summary: 'Kurz',
    language: 'de',
    photo: cover,
  })
})
