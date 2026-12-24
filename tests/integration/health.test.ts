import { expect, test } from 'vitest'
import postgres from 'postgres'
import { GET } from '../../src/routes/healthz/+server'

test('Readiness detects an unmigrated activity table without returning database errors', async () => {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1, prepare: false })
  const event = { locals: { db: { $client: sql } } } as unknown as Parameters<typeof GET>[0]
  try {
    expect((await GET(event)).status).toBe(200)
    // Shadow only this connection's audit table with the previous schema.
    await sql`create temporary table audit (id uuid)`
    const unavailable = await GET(event)
    expect(unavailable.status).toBe(503)
    expect(await unavailable.text()).toBe('unavailable')
    await sql`alter table pg_temp.audit add column summary text`
    expect((await GET(event)).status).toBe(200)
  } finally {
    await sql.end()
  }
})
