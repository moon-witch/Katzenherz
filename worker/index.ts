import { writeFile } from 'node:fs/promises'
import { scheduleRenewals } from '../src/lib/server/renewals'
import { processVideo } from './video'
import { requestCancellation } from '../src/lib/server/payments'
import { sendInvitation } from '../src/lib/server/gifts'
import { report, scheduleChecks, syncJournal } from '../src/lib/server/settlements'
import { deliver } from '../src/lib/server/delivery'
import postgres from 'postgres'
import { setTimeout as delay } from 'node:timers/promises'
import { runNext } from '../src/lib/server/jobs'
import { expireTransfers } from './transfers'
import { workerConfig } from '../src/lib/server/config'
const config = workerConfig.parse(process.env)
const sql = postgres(config.DATABASE_URL)
let running = true,
  nextCheck = 0
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => (running = false))
try {
  do {
    if (Date.now() >= nextCheck) {
      await expireTransfers(sql).catch(() => console.warn('Staged upload cleanup deferred'))
      await scheduleChecks(sql)
      await scheduleRenewals(sql, config.KH_RENEWAL_LEAD_HOURS)
      if (process.env.KH_STAGE === 'staging')
        await writeFile('/tmp/kh-heartbeat', String(Date.now()))
      nextCheck = Date.now() + 30000
    }
    const worked = await runNext(sql, async (kind, key) => {
      if (kind === 'video') return processVideo(sql, key)
      if (kind === 'stop') return requestCancellation(sql, key, process.env.KH_LOCAL_OUTAGE)
      if (kind === 'invite') return sendInvitation(sql, key)
      if (kind === 'sync') return syncJournal(sql)
      if (kind === 'settle') return report(sql)
      if (kind === 'notice') return deliver(sql, key)
      if (kind !== 'probe') throw Error('Unsupported job')
    })
    if (process.argv.includes('--once')) break
    if (!worked && process.argv.includes('--drain')) break
    if (!worked) await delay(1000)
  } while (running)
} finally {
  await sql.end()
}
