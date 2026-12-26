import { z } from 'zod'
import type { Sql } from 'postgres'
const feed = 'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist-90d.xml'
export function readRates(xml: string) {
  const rows = []
  for (const block of xml.split(/<Cube\s+time=/).slice(1)) {
    const day = /^['"]([\d-]+)['"]/.exec(block)?.[1]
    const rate = /<Cube\s+currency=['"]CHF['"]\s+rate=['"]([\d.]+)['"]/.exec(block)?.[1]
    rows.push({
      day: z.iso.date().parse(day),
      rate: z
        .string()
        .regex(/^[0-9]{1,3}(\.\d{1,6})?$/)
        .refine((v) => Number(v) > 0)
        .parse(rate),
    })
  }
  if (!rows.length) throw Error('Missing ECB rates')
  return rows
}
export async function refreshRates(sql: Sql) {
  const response = await fetch(feed, { signal: AbortSignal.timeout(10000), redirect: 'error' })
  if (!response.ok) throw Error('ECB unavailable')
  const rates = readRates(await response.text())
  await sql`insert into ecb_rates ${sql(rates, 'day', 'rate')} on conflict(day) do nothing`
}
