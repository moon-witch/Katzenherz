import { drizzle } from 'drizzle-orm/postgres-js'
import { local } from './local'
import { fixtures } from './fixtures'
const db = drizzle(local.DATABASE_URL)
try {
  await fixtures(db)
} finally {
  await db.$client.end()
}
