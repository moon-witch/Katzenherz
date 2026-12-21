import type { Sql } from 'postgres'
export async function runNext(sql: Sql, handle: (kind: string, key: string) => Promise<void>) {
  const [job] =
    await sql`update jobs set lease=gen_random_uuid(),due=now()+interval '60 seconds',attempts=attempts+1
 where id=(select id from jobs where done is null and attempts<5 and due<=now() order by due,id for update skip locked limit 1)
 returning id,kind,operation,lease`
  if (!job) return false
  try {
    await handle(job.kind, job.operation)
    await sql`update jobs set done=now(),lease=null,failure=null where id=${job.id} and lease=${job.lease}`
  } catch {
    await sql`update jobs set lease=null,failure='handler failed',due=now()+interval '1 second'*(power(2,attempts)+random()) where id=${job.id} and lease=${job.lease}`
  }
  return true
}
