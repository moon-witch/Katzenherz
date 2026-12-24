import { afterAll, expect, test } from 'vitest'
import postgres from 'postgres'
import { local } from '../../ops/local/config'
if (!/\/kh_test_[a-f0-9]{32}$/.test(local.DATABASE_URL)) throw Error('Use pnpm integration')
const sql = postgres(local.DATABASE_URL)
afterAll(() => sql.end())
test('W4 changing a staff grant permanently removes pending and elevated sessions for that identity only', async () => {
  const actor = crypto.randomUUID(),
    other = crypto.randomUUID()
  const start = async (user: string) => {
    const id = crypto.randomUUID()
    await sql`insert into sessions(id,"userId",token,"expiresAt") values(${id},${user},${crypto.randomUUID()},now()+interval '1 hour')`
    return id
  }
  for (const id of [actor, other])
    await sql`insert into users(id,name,email) values(${id},'Shared',${id + '@example.test'})`
  const unaffected = await start(other)
  await start(actor)
  await sql`insert into staff("userId",active) values(${actor},false)`
  expect(await sql`select id from sessions where "userId"=${actor}`).toHaveLength(0)
  const pending = await start(actor),
    verified = await start(actor)
  await sql`insert into challenges values(${pending},'example',true,now())`
  await sql`insert into enrolments(session,expires) values(${pending},now())`
  await sql`insert into passkeys(id,"userId","publicKey",counter) values(${actor},${actor},${actor},0)`
  await sql`insert into elevated(session,credential) values(${verified},${actor})`
  await sql`delete from staff where "userId"=${actor}`
  expect(await sql`select id from sessions where "userId"=${actor}`).toHaveLength(0)
  expect(
    await sql`select session from challenges where session=${pending} union all select session from enrolments where session=${pending} union all select session from elevated where session=${verified}`,
  ).toHaveLength(0)
  expect(await sql`select id from sessions where id=${unaffected}`).toHaveLength(1)
})
