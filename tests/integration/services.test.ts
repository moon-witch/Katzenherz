import { test, expect } from 'vitest'
import postgres from 'postgres'
import { S3Client, GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3'
import { runNext } from '../../src/lib/server/jobs'
import { local } from '../../ops/local'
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
