import { assertRevision, assertSchema } from '../src/lib/server/release'
import { pull } from '../src/lib/server/imports/instagramLive'
import { storage } from '../src/lib/server/media/storage'
import { multipart } from '../src/lib/server/media/multipart'
import { writeFile } from 'node:fs/promises'
import { scheduleOverdue, scheduleRenewals } from '../src/lib/server/payments/renewals'
import { processVideo } from './video'
import { requestCancellation } from '../src/lib/server/payments/payments'
import { sendInvitation } from '../src/lib/server/payments/gifts'
import { report, scheduleChecks, syncJournal } from '../src/lib/server/payments/settlements'
import { deliver } from '../src/lib/server/supporters/delivery'
import postgres from 'postgres'
import { setTimeout as delay } from 'node:timers/promises'
import { runNext } from '../src/lib/server/jobs'
import { expireTransfers } from './transfers'
import { workerConfig } from '../src/lib/server/config'
assertRevision(process.env)
const config = workerConfig.parse(process.env)
const media = storage(config)
const uploads = multipart(config)
const sql = postgres(config.DATABASE_URL)
let importAfter = 0
let importing: Promise<void> | undefined
let running = true,
  nextCheck = 0
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => (running = false))
try {
  await assertSchema(sql)
  do {
    if (!importing && config.KH_INSTAGRAM_TOKEN && Date.now() >= importAfter) {
      importAfter = Date.now() + 900000
      const token = config.KH_INSTAGRAM_TOKEN
      importing = Promise.resolve()
        .then(() => pull(sql, token, media))
        .then((more) => {
          if (more) importAfter = Date.now() + 5000
        })
        .catch(() => console.warn('Instagram import deferred'))
        .finally(() => {
          importing = undefined
        })
    }
    if (Date.now() >= nextCheck) {
      await expireTransfers(sql, uploads).catch(() =>
        console.warn('Staged upload cleanup deferred'),
      )
      await scheduleChecks(sql)
      await scheduleOverdue(sql)
      await scheduleRenewals(sql, config.KH_RENEWAL_LEAD_HOURS)
      if (process.env.KH_STAGE === 'staging')
        await writeFile('/tmp/kh-heartbeat', String(Date.now()))
      nextCheck = Date.now() + 30000
    }
    const worked = await runNext(sql, async (kind, key) => {
      if (kind === 'erase-photo') return media.erasePhoto(key)
      if (kind === 'video') return processVideo(sql, key, media)
      if (kind === 'stop') return requestCancellation(sql, key, process.env.KH_LOCAL_OUTAGE)
      if (kind === 'invite') return sendInvitation(sql, key)
      if (kind === 'sync') return void (await syncJournal(sql))
      if (kind === 'settle') return report(sql)
      if (kind === 'notice') return deliver(sql, key)
      if (kind !== 'probe') throw Error('Unsupported job')
    })
    if (process.argv.includes('--once')) break
    if (!worked && process.argv.includes('--drain')) break
    if (!worked) await delay(1000)
  } while (running)
} finally {
  await importing
  await sql.end()
}
