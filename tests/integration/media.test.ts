import { afterAll, test, expect } from 'vitest'
import postgres from 'postgres'
import { local } from '../../ops/local/config'
if (!/\/kh_test_[a-f0-9]{32}$/.test(local.DATABASE_URL)) throw Error('Use pnpm integration')
const sql = postgres(local.DATABASE_URL)
afterAll(() => sql.end())
const uuid = () => crypto.randomUUID()
const actor = '00000000-0000-4000-8000-000000000001'
import { expireTransfers } from '../../worker/transfers'
test('expired transfer cleanup survives outages, interruption and concurrent access', async () => {
  const ids = Array.from({ length: 6 }, uuid)
  for (const [i, id] of ids.entries())
    await sql`insert into editor_transfers(client,author,device,manifest,parts,updated)values(${id},${actor},gen_random_uuid(),'{}',${sql.json([{ Key: id, UploadId: id }])}::jsonb,'1980-01-01'::timestamp+${i}*interval '1 day')`
  const cleanup = async ({ Key }: { Key: string }) => {
    await sql.begin(async (tx) => {
      await tx`select from editor_transfers where client=${Key} for update nowait`
    })
    if (Key === ids[0]) throw Error('offline')
  }
  await expireTransfers(sql, { cleanup })
  await expireTransfers(sql, { cleanup })
  expect(
    Array.from(await sql`select client,failures from editor_transfers where client in ${sql(ids)}`),
  ).toEqual([{ client: ids[0], failures: 1 }])
  await sql`update editor_transfers set retry_at=now()-interval '1 minute' where client=${ids[0]}`
  await expireTransfers(sql, { cleanup: async () => {} })
  expect(await sql`select from editor_transfers where client=${ids[0]}`).toHaveLength(0)
})
