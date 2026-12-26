import type { Sql } from 'postgres'
export type Lane = 'stop' | 'notice' | 'other' | 'media'
export type Handler = (kind: string, key: string, signal: AbortSignal) => Promise<void>

// An interrupted last attempt needs investigation, especially after an SMTP handoff.
export async function recoverInterrupted(sql: Sql) {
  return sql`update jobs set lease=null,failure='final attempt interrupted'
 where done is null and attempts>=5 and lease is not null and due<=now() returning kind`
}

export async function runNext(
  sql: Sql,
  handle: Handler,
  lane?: Lane,
  leaseMs = 60000,
  videoReady = true,
) {
  const filter =
    lane === 'other'
      ? sql`and kind not in ('stop','notice','video','erase-photo')`
      : lane === 'media'
        ? sql`and kind in ('video','erase-photo')`
        : lane
          ? sql`and kind=${lane}`
          : sql``
  const [job] =
    await sql`update jobs set lease=gen_random_uuid(),due=clock_timestamp()+interval '1 millisecond'*${leaseMs},attempts=attempts+1
 where id=(select id from jobs where done is null and attempts<5 and due<=now() ${filter} ${videoReady ? sql`` : sql`and kind<>'video'`} order by due,id for update skip locked limit 1)
 returning id,kind,operation,lease`
  if (!job) return false
  const owner = new AbortController()
  let pending: Promise<void> | undefined
  const started = Date.now()
  async function extend() {
    try {
      const rows =
        await sql`update jobs set due=clock_timestamp()+interval '1 millisecond'*${leaseMs}
    where id=${job.id} and lease=${job.lease} and done is null and due>clock_timestamp() returning id`
      if (!rows.length) owner.abort()
    } catch {
      owner.abort()
    }
  }
  const timer = setInterval(() => {
    if (!pending && !owner.signal.aborted)
      pending = extend().finally(() => {
        pending = undefined
      })
  }, leaseMs / 4)
  let success = false
  try {
    await handle(job.kind, job.operation, owner.signal)
    success = true
  } catch {
    // Never persist exception text, URLs or delivery addresses.
  } finally {
    clearInterval(timer)
    await pending
  }
  if (owner.signal.aborted) return true
  if (success)
    await sql`update jobs set done=now(),lease=null,failure=null where id=${job.id} and lease=${job.lease} and due>clock_timestamp()`
  else
    await sql`update jobs set lease=null,failure='handler failed',due=now()+interval '1 second'*(power(2,attempts)+random()) where id=${job.id} and lease=${job.lease} and due>clock_timestamp()`
  if (Date.now() - started > 10000)
    console.warn('Slow job', { kind: job.kind, durationMs: Date.now() - started })
  return true
}
