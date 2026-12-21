import { expect, test } from 'vitest'
import { monthly } from '../../src/lib/server/quote'
import { webConfig, workerConfig } from '../../src/lib/server/config'
test.each(['PayPal', 'TWINT'])('D3 fixed price for %s', (method) => {
  for (const rappen of [1499, 1500, 1501])
    expect(monthly.safeParse({ method, rappen }).success).toBe(rappen === 1500)
})
test('separate environment requirements', () => {
  const env = { DATABASE_URL: 'postgres://localhost/db' }
  expect(webConfig.safeParse(env).success).toBe(false)
  expect(workerConfig.safeParse(env).success).toBe(true)
  expect(workerConfig.safeParse({}).success).toBe(false)
})
