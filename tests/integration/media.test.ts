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
import { createHash } from 'node:crypto'
import { processVideo, expireClips } from '../../worker/video'
test('transient failure, incomplete output and competing edits do not reject valid footage', async () => {
  const source = Buffer.from('fixture')
  const checksum = createHash('sha256').update(source).digest('hex')
  const video = uuid(),
    animal = '00000000-0000-4000-8000-000000000010'
  await sql`insert into supporter_updates(author,animal,content,video,"videoChecksum")values(${actor},${animal},'{}',${video},${checksum})`
  const output = async () => ({ clip: source, poster: source, duration: 1000 })
  const state = async () =>
    (await sql`select playback,rejected from supporter_updates where video=${video}`)[0]
  const run = (storeClip: (id: string) => Promise<void>, convert = output) =>
    processVideo(
      sql,
      'video:' + video,
      { videoSource: async () => new Uint8Array(source), storeClip },
      new AbortController().signal,
      convert,
    )
  const fail = async () => {
    throw Error('timeout')
  }
  await expect(run(fail, fail)).rejects.toThrow('timeout')
  expect(await state()).toMatchObject({ rejected: false, playback: null })
  await expect(run(fail)).rejects.toThrow('timeout')
  await run(async () => {
    await sql`update supporter_updates set discarded=now() where video=${video}`
  })
  expect((await state()).playback).toBeNull()
  await sql`update supporter_updates set discarded=null where video=${video}`
  await run(async () => {})
  const attached = (await state()).playback
  expect(attached).toBeTruthy()
  await sql`insert into clip_staging(id)values(${attached})`
  await sql`update clip_staging set due=now()`
  const deleted: string[] = []
  await expireClips(sql, {
    eraseClip: async (id) => {
      deleted.push(id)
    },
  })
  expect(deleted).toHaveLength(2)
  expect(deleted).not.toContain(attached)
})
test('a malformed source with matching checksum is rejected before upload', async () => {
  const video = uuid(),
    source = Buffer.from('unsupported'),
    checksum = createHash('sha256').update(source).digest('hex')
  await sql`insert into supporter_updates(author,animal,content,video,"videoChecksum")values(${actor},'00000000-0000-4000-8000-000000000010','{}',${video},${checksum})`
  await processVideo(
    sql,
    'video:' + video,
    {
      videoSource: async () => new Uint8Array(source),
      storeClip: async () => {
        throw Error('unexpected write')
      },
    },
    new AbortController().signal,
  )
  expect((await sql`select rejected from supporter_updates where video=${video}`)[0].rejected).toBe(
    true,
  )
})
