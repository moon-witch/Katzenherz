import type { Sql } from 'postgres'
import type { multipart, Upload } from '../src/lib/server/media/multipart'

// A cleanup token retires the multipart keys. Expired claims can safely repeat deletes.
export async function expireTransfers(
  sql: Sql,
  store: Pick<ReturnType<typeof multipart>, 'cleanup'>,
) {
  const rows = await sql<
    { client: string; parts: Upload[]; cleanup: string; draft: string | null }[]
  >`
 with candidates as (
 select client from editor_transfers where failures<5 and (retry_at is null or retry_at<=now())
 and ((draft is not null and jsonb_array_length(parts)>0) or (draft is null and updated<now()-interval '7 days'))
 order by updated limit 5 for update skip locked)
 update editor_transfers t set cleanup=gen_random_uuid(),retry_at=now()+interval '10 minutes'
 from candidates c where c.client=t.client returning t.client,t.parts,t.cleanup,t.draft`
  for (const row of rows) {
    try {
      for (const part of row.parts) await store.cleanup(part)
    } catch {
      const [failure] =
        await sql`update editor_transfers set failures=failures+1,retry_at=now()+interval '5 minutes'*(failures+1) where client=${row.client} and cleanup=${row.cleanup} returning failures`
      if (failure?.failures === 5) console.warn('Transfer cleanup requires review')
      continue
    }
    if (row.draft)
      await sql`update editor_transfers set parts='[]',cleanup=null,retry_at=null,failures=0 where client=${row.client} and cleanup=${row.cleanup}`
    else
      await sql`delete from editor_transfers where client=${row.client} and cleanup=${row.cleanup}`
  }
}
