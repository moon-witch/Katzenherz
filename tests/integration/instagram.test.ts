import { test, expect, afterAll } from 'vitest'
import postgres from 'postgres'
import { local } from '../../ops/local/config'
import { handle, syncImports, sampleFeed, suggest } from '../../src/lib/server/imports/instagram'
if (!/\/kh_test_[a-f0-9]{32}$/.test(local.DATABASE_URL)) throw Error('Use pnpm integration')
const sql = postgres(local.DATABASE_URL)
afterAll(() => sql.end())
test('V1 durable cursor, cutoff, source order and duplicate sync', async () => {
  await sql`delete from instagram_posts`
  await sql`update instagram_account set synced=null`
  await expect(
    syncImports(sql, async (since, cursor) => {
      if (cursor) throw Error('interrupted')
      return sampleFeed(since, cursor)
    }),
  ).rejects.toThrow('interrupted')
  expect(
    (await sql`select cursor,synced from instagram_account where handle=${handle}`)[0],
  ).toMatchObject({
    cursor: '2',
    synced: null,
  })
  await syncImports(sql, sampleFeed)
  await syncImports(sql, async (_, cursor) => sampleFeed(new Date(0), cursor))
  const rows = await sql`select * from instagram_posts order by source`
  expect(rows.map((p) => p.kind)).toEqual(['image', 'carousel', 'reel'])
  expect(rows[1].media).toEqual(['amber', 'pirate'])
  expect(rows.every((p) => p.handle === handle && !p.closed)).toBe(true)
})
test('V2 names, tags, aliases and conflicting evidence', () => {
  const cats = ['Luna', 'Luna', 'Nino'].map((name, i) => ({
    name,
    id: String(i),
    location: i ? 'Patras' : 'Athen',
    aliases: i === 2 ? ['Νίνος'] : [],
    photo: null,
  }))
  expect(suggest('#Luna #Patras', cats).choice?.id).toBe('1')
  expect(suggest('ΝΙΝΟΣ', cats).choice?.id).toBe('2')
  for (const text of [
    'Luna',
    'Luna und Nino',
    'Nino in Athen',
    'unbekannt',
    'Lunatic',
    'Luna #Patras #Athen',
  ])
    expect(suggest(text, cats).choice).toBeUndefined()
})
