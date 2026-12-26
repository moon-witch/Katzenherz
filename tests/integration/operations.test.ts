import { afterAll, test, expect } from 'vitest'
import postgres from 'postgres'
import { local } from '../../ops/local/config'
import { withKai, kaiSearch, kaiPreview } from '../../src/lib/server/kai/operations'
import { searchCats } from '../../src/lib/server/supporters/audience'
import { operationPath } from '../../src/lib/kai/operations'

if (!/\/kh_test_[a-f0-9]{32}$/.test(local.DATABASE_URL)) throw Error('Use pnpm integration')
const sql = postgres(local.DATABASE_URL)
afterAll(() => sql.end())
const uuid = () => crypto.randomUUID()
async function editor() {
  const [{ actor }] = await sql`select "userId" actor from staff where active`
  const sid = uuid()
  await sql`insert into sessions(id,"userId",token,"expiresAt")values(${sid},${actor},${uuid()},now()+interval '1 hour')`
  await sql`insert into passkeys(id,"userId","publicKey",counter)values(${actor},${actor},${actor},0) on conflict do nothing`
  await sql`insert into elevated(session,credential)values(${sid},${actor})`
  return { db: { $client: sql }, editor: actor, sid, requestId: uuid() } as unknown as App.Locals
}
test('Kai discovery, bounded manual parity, active direct sponsors and session revocation', async () => {
  const locals = await editor(),
    cat = uuid(),
    donor = uuid()
  await sql`insert into locations(name) values('Chania') on conflict do nothing`
  await sql`insert into animals(id,name,sex,"locationId",listed) select ${cat},'000 Pilot','w',id,true from locations where name='Chania'`
  await sql`insert into direct_donors(id,email,name,language,address,phone,history,member,accepted,delivery)values(${donor},${locals.editor + '@example.test'},'Example','de','','','[]',${locals.editor!},now(),'accepted')`
  await sql`insert into direct_sponsorships(donor,animal,amount,starts)values(${donor},${cat},1500,current_date-10)`
  expect(operationPath('Welche Katzen auf Kreta haben momentan weniger als drei Paten?')).toBe(
    '/katzen/paten?kai=1&region=crete&below=3',
  )
  const input = { region: 'crete', below: 3, offset: 0 } as const
  const result = await kaiSearch(locals, input)
  expect(result).toEqual(await searchCats(locals, input))
  expect(result.cats.find((c) => c.id === cat)?.active).toBe(1)
  expect(JSON.stringify(result)).not.toContain(locals.editor)
  expect((await kaiSearch(locals, { ...input, below: 1 })).cats.some((c) => c.id === cat)).toBe(
    false,
  )
  expect(
    operationPath('Bereite für alle bisherigen Paten von Luna eine persönliche Nachricht vor.'),
  ).toContain('name=Luna')
  const before = await sql`select count(*) from notices`
  expect(await kaiPreview(locals, { animal: cat })).toMatchObject({ active: 1, past: 0 })
  await sql`update direct_sponsorships set ends=current_date-2 where donor=${donor}`
  const preview = await kaiPreview(locals, { animal: cat })
  expect(preview).toMatchObject({ active: 0, past: 1 })
  expect(JSON.stringify(preview)).not.toContain('@')
  expect(await sql`select count(*) from notices`).toEqual(before)
  await withKai(locals, async (client) => {
    expect((await client.listTools()).tools.map((t) => t.name)).toContain('search_cats')
    await sql`delete from elevated where session=${locals.sid!}`
    expect((await client.callTool({ name: 'search_cats', arguments: input })).isError).toBe(true)
  })
})
