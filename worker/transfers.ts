import type { Sql } from 'postgres'
import { multipart, type Upload } from '../src/lib/server/media/multipart'
import { webConfig } from '../src/lib/server/config'

// Keep completed receipts for idempotent retries, but release the temporary objects.
export async function expireTransfers(sql: Sql) {
  await sql.begin(async (tx) => {
    const rows = await tx<{ client: string; parts: Upload[]; draft: string | null }[]>`
    select client,parts,draft from editor_transfers
    where (draft is not null and jsonb_array_length(parts)>0) or (draft is null and updated<now()-interval '7 days')
    order by updated limit 5 for update skip locked`
    if (!rows.length) return
    const store = multipart(webConfig.parse(process.env))
    for (const row of rows) {
      for (const part of row.parts) await store.cleanup(part)
      if (row.draft) await tx`update editor_transfers set parts='[]' where client=${row.client}`
      else await tx`delete from editor_transfers where client=${row.client}`
    }
  })
}
