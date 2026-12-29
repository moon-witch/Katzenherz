import { refreshRates } from '../src/lib/server/payments/rates'
import { checkVideo } from './codecs'
import { assertRevision, assertSchema } from '../src/lib/server/release'
import { pull, expireImports } from '../src/lib/server/imports/instagramLive'
import { storage } from '../src/lib/server/media/storage'
import { multipart } from '../src/lib/server/media/multipart'
import { writeFile } from 'node:fs/promises'
import { scheduleOverdue, scheduleRenewals } from '../src/lib/server/payments/renewals'
import { processVideo, expireClips } from './video'
import { requestCancellation } from '../src/lib/server/payments/payments'
import { sendInvitation } from '../src/lib/server/payments/gifts'
import { report, scheduleChecks, syncJournal } from '../src/lib/server/payments/settlements'
import { deliverAnnual } from '../src/lib/server/supporters/annual'
import { deliver } from '../src/lib/server/supporters/delivery'
import postgres from 'postgres'
import { setTimeout as delay } from 'node:timers/promises'
import { runNext, recoverInterrupted, type Handler, type Lane } from '../src/lib/server/jobs'
import { expireTransfers } from './transfers'
import { workerConfig } from '../src/lib/server/config'
let nextRateCheck = 0
assertRevision(process.env)
const config = workerConfig.parse(process.env)
let videoReady = true
try {
  checkVideo()
} catch {
  videoReady = false
  console.warn(
    'Video jobs paused. Check FFmpeg with libwebp, libvpx-vp9 and libopus and restart this worker.',
  )
}
const media = storage(config)
const uploads = multipart(config)
const sql = postgres(
  config.DATABASE_URL,
  process.env.KH_STAGE === 'production'
    ? { connection: { options: '-c kh.publication=production' } }
    : {},
)
let importAfter = 0
let importing: Promise<void> | undefined
let running = true,
  nextCheck = 0
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => (running = false))
const handle: Handler = async (kind, key, signal) => {
  if (kind === 'erase-photo') return media.erasePhoto(key)
  if (kind === 'video') return processVideo(sql, key, media, signal)
  if (kind === 'stop') return requestCancellation(sql, key, process.env.KH_LOCAL_OUTAGE)
  if (kind === 'invite') return sendInvitation(sql, key)
  if (kind === 'sync') return void (await syncJournal(sql))
  if (kind === 'settle') return report(sql)
  if (kind === 'statement') return deliverAnnual(sql, key)
  if (kind === 'notice') return deliver(sql, key)
  if (kind !== 'probe') throw Error('Unsupported job')
}
let cleaning: Promise<void> | undefined
async function schedule() {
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

  if (!cleaning)
    cleaning = expireTransfers(sql, uploads)
      .then(() => expireClips(sql, media))
      .then(() => expireImports(sql, media))
      .catch(() => console.warn('Staged upload cleanup deferred'))
      .finally(() => {
        cleaning = undefined
      })
  await sql`delete from pending_contacts where expires<=now()`
  await recoverInterrupted(sql)
  if (
    !process.argv.includes('--drain') &&
    !process.argv.includes('--once') &&
    Date.now() > nextRateCheck
  ) {
    nextRateCheck = Date.now() + 3600000
    void refreshRates(sql).catch(() => console.warn('ECB refresh deferred'))
  }
  await scheduleChecks(sql)
  await scheduleOverdue(sql)
  await scheduleRenewals(sql, config.KH_RENEWAL_LEAD_HOURS)
  const delayed =
    await sql`select kind,count(*)::int as waiting, floor(extract(epoch from now()-min(due)))::int as seconds
    from jobs where done is null and attempts<5 and due<now()-interval '1 minute' group by kind`
  for (const row of delayed) console.warn('Delayed jobs', row)
  if (config.KH_STAGE) await writeFile('/tmp/kh-heartbeat', String(Date.now()))
  nextCheck = Date.now() + 30000
}
async function consume(lane?: Lane) {
  while (running) {
    if (!lane && Date.now() >= nextCheck) await schedule()
    const worked = await runNext(sql, handle, lane, 60000, videoReady)
    if (!lane && (process.argv.includes('--once') || !worked)) return
    if (!worked) await delay(500)
  }
}
async function scheduler() {
  while (running) {
    if (Date.now() >= nextCheck) await schedule()
    await delay(500)
  }
}
try {
  await assertSchema(sql)
  if (config.KH_MAIL_APPROVED === 'rehearsal') {
    // Check the database without claiming jobs, recovering leases or scheduling work.
    while (running) {
      if (Date.now() >= nextCheck) {
        await sql`select 1`
        await writeFile('/tmp/kh-heartbeat', String(Date.now()))
        nextCheck = Date.now() + 30000
      }
      if (process.argv.includes('--once') || process.argv.includes('--drain')) break
      await delay(500)
    }
  } else if (process.argv.includes('--once') || process.argv.includes('--drain')) await consume()
  else {
    const loops = [
      scheduler(),
      consume('stop'),
      consume('notice'),
      consume('media'),
      consume('other'),
    ]
    try {
      await Promise.all(loops)
    } finally {
      running = false
      await Promise.allSettled(loops)
    }
  }
} finally {
  await Promise.all([importing, cleaning])
  await sql.end()
}
