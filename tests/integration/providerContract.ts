import { describe, expect, test } from 'vitest'
import type { Sql } from 'postgres'

// A driver maps synthetic, authenticated provider input to durable application
// events. Keep receipt separate from processing so a worker can die in between.
type Evidence = {
  order: string
  externalId: string
  reference: string
  kind: 'paid' | 'failed' | 'refund'
  period: number
  occurred: string
  amount: number
}
export interface ProviderDriver {
  label: string
  currency: 'CHF' | 'EUR'
  start: (payer: string, key: string, amount: number) => Promise<string>
  receive: (event: Evidence) => Promise<string>
  process: (event: string) => Promise<string>
}
export function providerContract(sql: Sql, member: () => Promise<string>, driver: ProviderDriver) {
  const uuid = () => crypto.randomUUID()
  const amount = 2575
  const evidence = (
    order: string,
    period: number,
    occurred: string,
    kind: Evidence['kind'] = 'paid',
  ): Evidence => ({ order, period, occurred, kind, amount, externalId: uuid(), reference: uuid() })
  const post = async (e: Evidence) => driver.process(await driver.receive(e))
  describe(driver.label + ' ' + driver.currency, () => {
    test('lost checkout response, interrupted receipt and concurrent retries settle once', async () => {
      const user = await member(),
        key = uuid()
      const start = () => driver.start(user, key, amount)
      const order = await start()
      expect(await start()).toBe(order)
      const paid = evidence(order, 0, '2026-12-25T10:00Z')
      const saved = await driver.receive(paid)
      expect(await sql`select from ledger where intent=${order}`).toHaveLength(0)
      expect(await driver.receive(paid)).toBe(saved)
      await expect(driver.receive({ ...paid, amount: amount + 1 })).rejects.toThrow()
      await Promise.all([driver.process(saved), post(paid), post({ ...paid, externalId: uuid() })])
      expect(await sql`select from ledger where intent=${order} and accepted`).toHaveLength(1)
      expect(await sql`select from coverage where contract=${order}`).toHaveLength(1)
      expect(await sql`select from payment_orders where payer=${user}`).toHaveLength(1)
    })
    test('a late failure cannot undo the renewal or generate another notice', async () => {
      const order = await driver.start(await member(), uuid(), amount)
      expect(await post(evidence(order, 0, '2026-11-25T10:00Z'))).toBe('paid')
      const renewal = evidence(order, 1, '2026-12-25T10:00Z')
      expect(await post(renewal)).toBe('paid')
      expect(await post(evidence(order, 1, '2026-12-25T09:00Z', 'failed'))).toBe('superseded')
      expect(await post(renewal)).toBe('paid')
      expect(await sql`select from coverage where contract=${order}`).toHaveLength(2)
      expect(
        await sql`select from notices where target=${order} and purpose='failure'`,
      ).toHaveLength(0)
    })
    test('repeated collection failures notify once and recovery covers only one period', async () => {
      const order = await driver.start(await member(), uuid(), amount)
      expect(await post(evidence(order, 0, '2026-11-25T10:00Z'))).toBe('paid')
      const first = evidence(order, 1, '2026-12-25T10:00Z', 'failed')
      const second = evidence(order, 1, '2026-12-25T11:00Z', 'failed')
      await Promise.all([post(first), post(first), post(second)])
      expect(
        await sql`select from notices where target=${order} and purpose='failure'`,
      ).toHaveLength(1)
      const pending = await driver.receive(evidence(order, 1, '2026-12-25T12:00Z'))
      expect(await sql`select from coverage where contract=${order} and period=1`).toHaveLength(0)
      await Promise.all([driver.process(pending), driver.process(pending)])
      expect(await sql`select from coverage where contract=${order} and period=1`).toHaveLength(1)
      expect(
        await sql`select from ledger where intent=${order} and period=1 and accepted`,
      ).toHaveLength(1)
    })
    test('duplicate refunds reverse the original valuation once and preserve paid history', async () => {
      const order = await driver.start(await member(), uuid(), amount)
      expect(await post(evidence(order, 0, '2026-12-25T10:00Z'))).toBe('paid')
      const refund = evidence(order, 0, '2027-01-11T10:00Z', 'refund')
      await Promise.all([post(refund), post(refund)])
      const [net] =
        await sql`select count(*)::int entries,sum(amount)::int native,sum("reportingChf")::int chf from ledger where intent=${order} and accepted`
      expect(net).toEqual({ entries: 2, native: 0, chf: 0 })
      expect(await sql`select from coverage where contract=${order}`).toHaveLength(1)
      expect(await sql`select from collection_holds where contract=${order}`).toHaveLength(1)
    })
    if (driver.currency === 'EUR')
      test('stale rate leaves an interrupted payment retryable', async () => {
        const order = await driver.start(await member(), uuid(), amount)
        const payment = evidence(order, 0, '2025-03-19T10:00Z')
        await sql`insert into ecb_rates values('2025-03-04',0.91)`
        expect(await post(payment)).toBe('awaiting-rate')
        expect(await sql`select from coverage where contract=${order}`).toHaveLength(0)
        await sql`insert into ecb_rates values('2025-03-18',0.94)`
        expect(await post(payment)).toBe('paid')
        expect(
          await sql`select "rateDay"::text as day from ledger where intent=${order}`,
        ).toMatchObject([{ day: '2025-03-18' }])
      })
  })
}
