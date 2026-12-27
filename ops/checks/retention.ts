import postgres, { type Sql } from 'postgres'
import { pathToFileURL } from 'node:url'

// Only static column expressions enter these queries. Never select content or identifiers.
const records = [
  ['jobs', 'coalesce(done,due)', 'done is null'],
  ['notices', 'created', 'true'],
  ['invitation_attempts', 'started', "outcome in ('pending','uncertain')"],
  ['direct_donors', '"createdAt"', 'true'],
  ['certificate_uploads', 'created', 'true'],
  ['annual_statements', 'created', 'true'],
  ['transfer_evidence', 'recorded', 'true'],
  ['ledger', 'booked', 'true'],
  ['payment_cases', 'created', 'resolution is null'],
  ['audit', 'at', 'true'],
  ['editorial_suggestions', 'created', 'false'],
  ['profile_drafts', 'updated', 'true'],
  ['supporter_updates', 'created', 'true'],
  ['editor_transfers', 'updated', 'draft is not null or cleanup is not null'],
  ['clip_staging', "due-interval '24 hours'", 'true'],
  ['instagram_staging', "expires-interval '7 days'", 'true'],
] as const
export async function retention(sql: Sql) {
  return sql.begin('isolation level repeatable read read only', async (tx) => {
    await tx`set local statement_timeout='15s'`
    const result = []
    for (const [category, date, hold] of records) {
      const [counts] = await tx<
        {
          total: number
          recent: number
          older: number
          year_plus: number
          attention: number
          bytes: string
        }[]
      >`select count(*)::int as total,
 count(*) filter(where age<interval '30 days')::int as recent,
 count(*) filter(where age>=interval '30 days' and age<interval '365 days')::int as older,
 count(*) filter(where age>=interval '365 days')::int as year_plus,
 count(*) filter(where protected)::int as attention,
 pg_total_relation_size(${category}::regclass)::text as bytes
 from (select now()-(${tx.unsafe(date)}) as age,(${tx.unsafe(hold)}) as protected from ${tx(category)}) metrics`
      result.push({ category, ...counts })
    }
    return result
  })
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (!process.env.DATABASE_URL) throw Error('Provide a read-only database connection')
  const sql = postgres(process.env.DATABASE_URL, { max: 1 })
  try {
    console.table(await retention(sql))
  } finally {
    await sql.end()
  }
}
