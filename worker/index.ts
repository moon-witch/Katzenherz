import { deliver } from '../src/lib/server/delivery'
import postgres from 'postgres'
import { setTimeout as delay } from 'node:timers/promises'
import { runNext } from '../src/lib/server/jobs'
import { workerConfig } from '../src/lib/server/config'
const sql = postgres(workerConfig.parse(process.env).DATABASE_URL)
let running = true
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => (running = false))
try {
  do {
    const worked = await runNext(sql, async (kind, key) => {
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
