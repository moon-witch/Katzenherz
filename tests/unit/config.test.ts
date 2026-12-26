import { expect, test } from 'vitest'
import { monthly } from '../../src/lib/server/payments/quote'
import { webConfig, workerConfig } from '../../src/lib/server/config'
test.each(['PayPal', 'TWINT'])('D3 flexible monthly price for %s', (method) => {
  for (const rappen of [1499, 1500, 1501, 2500, 5000, 4500, 2147483648, 1500.5])
    expect(monthly.safeParse({ method, rappen }).success).toBe(
      Number.isInteger(rappen) && rappen >= 1500 && rappen <= 2147483647,
    )
})
test('separate environment requirements', () => {
  const env = { DATABASE_URL: 'postgres://localhost/db' }
  expect(webConfig.safeParse(env).success).toBe(false)
  expect(workerConfig.parse(env).KH_RENEWAL_LEAD_HOURS).toBe(72)
  expect(workerConfig.parse({ ...env, KH_RENEWAL_LEAD_HOURS: '24' }).KH_RENEWAL_LEAD_HOURS).toBe(24)
  for (const value of ['0', '-1', '1.5', '673', 'NaN'])
    expect(workerConfig.safeParse({ ...env, KH_RENEWAL_LEAD_HOURS: value }).success).toBe(false)
  expect(workerConfig.safeParse({}).success).toBe(false)
})
