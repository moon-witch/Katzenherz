import { drizzle } from 'drizzle-orm/postgres-js'
import { local } from './config'
import { sampleFeed, syncImports, handle } from '../../src/lib/server/imports/instagram'
import { fixtures } from '../fixtures'
const db = drizzle(local.DATABASE_URL)
try {
  await fixtures(db)
  await db.$client`insert into instagram_account(handle,activated) values(${handle},'2026-12-18T00:00Z') on conflict do nothing`
  await syncImports(db.$client, sampleFeed)
} finally {
  await db.$client.end()
}
