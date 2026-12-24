import { createHash } from 'node:crypto'
import { multipart } from '../../src/lib/server/media/multipart'
import { partSize } from '../../src/lib/offline/transfer'
import { test, expect } from 'vitest'
import postgres from 'postgres'
import { S3Client, GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3'
import { runNext } from '../../src/lib/server/jobs'
import { local } from '../../ops/local/config'
test('F5 Garage immutable fixture with range', async () => {
  const client = new S3Client({
    region: 'garage',
    endpoint: local.S3_ENDPOINT,
    forcePathStyle: true,
    credentials: { accessKeyId: local.S3_PRIVATE_KEY, secretAccessKey: local.S3_PRIVATE_SECRET },
  })
  const key = { Bucket: 'kh-private', Key: crypto.randomUUID() }
  await client.send(new PutObjectCommand({ ...key, Body: 'fixture' }))
  for (const [Range, value] of [
    [undefined, 'fixture'],
    ['bytes=1-3', 'ixt'],
  ]) {
    const result = await client.send(new GetObjectCommand({ ...key, Range }))
    expect(await result.Body?.transformToString()).toBe(value)
  }
  await expect(
    client.send(new PutObjectCommand({ ...key, Bucket: 'kh-public', Body: 'denied' })),
  ).rejects.toMatchObject({ $metadata: { httpStatusCode: 403 } })
  client.destroy()
})
test('F5 competing workers run one probe', async () => {
  const db = postgres(local.DATABASE_URL)
  try {
    const key = crypto.randomUUID()
    await db`insert into jobs(operation,kind,due) values (${key},'probe','2000-01-01')`
    let calls = 0
    await Promise.all(
      [1, 2].map(() =>
        runNext(db, async (kind, id) => {
          if (id === key) calls++
          else if (kind !== 'probe') throw Error()
        }),
      ),
    )
    expect(calls).toBe(1)
  } finally {
    await db.end()
  }
})
test('F5 expired lease recovers, retries stop at five', async () => {
  const db = postgres(local.DATABASE_URL)
  try {
    const key = crypto.randomUUID()
    await db`insert into jobs(operation,kind,due,lease,attempts) values (${key},'probe','1990-01-01',gen_random_uuid(),4)`
    await runNext(db, async () => {
      throw Error('not persisted')
    })
    const [row] = await db`select attempts,failure,lease from jobs where operation=${key}`
    expect(row).toMatchObject({ attempts: 5, failure: 'handler failed', lease: null })
    await db`update jobs set due='1990-01-01' where operation=${key}`
    let repeated = false
    await runNext(db, async (_, id) => {
      repeated = id === key
    })
    expect(repeated).toBe(false)
  } finally {
    await db.end()
  }
})

test('W5 direct staged upload reconciles parts, verifies checksum and replays completion', async () => {
  const store = multipart(local)
  const item = await store.start()
  try {
    const source = Buffer.alloc(partSize + 1234, 17)
    const checksum = createHash('sha256').update(source).digest('hex')
    const first = await store.ticket(item, source.length)
    expect(first.urls.map((p) => p.number)).toEqual([1, 2])
    const send = async (url: string, body: Buffer) => {
      const res = await fetch(url, {
        method: 'PUT',
        body: new Uint8Array(body),
        headers: { Origin: 'http://localhost:54173' },
      })
      expect(res.status).toBe(200)
      expect(res.headers.get('access-control-allow-origin')).toBe('http://localhost:54173')
      return res.headers.get('etag')
    }
    const etag = await send(first.urls[0].url, source.subarray(0, partSize))
    const next = await store.ticket(item, source.length)
    expect(next.done).toEqual([{ number: 1, etag }])
    expect(next.urls.map((p) => p.number)).toEqual([2])
    await send(next.urls[0].url, source.subarray(partSize))
    await expect(store.finish(item, source.length, '0'.repeat(64))).rejects.toMatchObject({
      status: 422,
    })
    const bytes = await store.finish(item, source.length, checksum)
    expect(Buffer.from(bytes).equals(source)).toBe(true)
  } finally {
    await store.cleanup(item)
  }
  const abandoned = await store.start()
  await store.cleanup(abandoned)
  await expect(store.ticket(abandoned, 20)).rejects.toBeDefined()
}, 30000)
