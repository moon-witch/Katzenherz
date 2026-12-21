import 'dotenv/config'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { workerConfig } from '../src/lib/server/config'
const db = drizzle(workerConfig.parse(process.env).DATABASE_URL)
try {
  await migrate(db, { migrationsFolder: 'migrations' })
} finally {
  await db.$client.end()
}
