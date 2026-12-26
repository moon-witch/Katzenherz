import { readMigrationFiles } from 'drizzle-orm/migrator'
import type { Sql } from 'postgres'

export async function verifyHistory(sql: Sql, complete = false, folder = 'migrations') {
  const expected = readMigrationFiles({ migrationsFolder: folder })
  const [table] = await sql`select to_regclass('drizzle.__drizzle_migrations') as relation`
  const actual = table.relation
    ? await sql`select hash,created_at from drizzle.__drizzle_migrations order by created_at`
    : []
  if (
    !expected.length ||
    (complete && actual.length !== expected.length) ||
    expected.some((m, i) => i > 0 && m.folderMillis <= expected[i - 1].folderMillis)
  )
    throw Error('Unexpected migration count or ordering')
  for (const [index, row] of actual.entries()) {
    const file = expected[index]
    if (!file || file.folderMillis !== Number(row.created_at) || file.hash !== row.hash)
      throw Error('Migration history differs at index ' + index)
  }
}
