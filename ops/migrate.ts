import 'dotenv/config'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { database } from '../src/lib/server/config'
const db = drizzle(database.parse(process.env).DATABASE_URL)
try {
  await migrate(db, { migrationsFolder: 'migrations' })
} finally {
  await db.$client.end()
}
