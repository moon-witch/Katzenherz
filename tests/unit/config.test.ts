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
  const db = { DATABASE_URL: 'postgres://localhost/db' }
  expect(webConfig.safeParse(db).success).toBe(false)
  expect(workerConfig.safeParse(db).success).toBe(false)
  const secret = 'x'.repeat(32)
  const env = {
    ...db,
    ORIGIN: 'http://localhost:5173',
    SMTP_HOST: '127.0.0.1',
    SMTP_PORT: 51025,
    BETTER_AUTH_SECRET: secret,
    S3_ENDPOINT: 'http://localhost:53900',
    S3_STAGED_KEY: 'stage',
    S3_PRIVATE_KEY: 'private',
    S3_PUBLIC_KEY: 'public',
    S3_STAGED_SECRET: secret,
    S3_PRIVATE_SECRET: secret,
    S3_PUBLIC_SECRET: secret,
  }
  expect(workerConfig.safeParse({ ...env, SMTP_HOST: 'external.test' }).success).toBe(false)
  expect(workerConfig.safeParse({ ...env, S3_PRIVATE_SECRET: '' }).success).toBe(false)
  expect(
    workerConfig.safeParse({
      ...env,
      KH_STAGE: 'staging',
      ORIGIN: 'https://staging.example.test',
      SMTP_HOST: 'mailpit',
      SMTP_PORT: 1025,
    }).success,
  ).toBe(true)
  expect(workerConfig.parse(env).KH_RENEWAL_LEAD_HOURS).toBe(72)
  expect(workerConfig.parse({ ...env, KH_RENEWAL_LEAD_HOURS: '24' }).KH_RENEWAL_LEAD_HOURS).toBe(24)
  for (const value of ['0', '-1', '1.5', '673', 'NaN'])
    expect(workerConfig.safeParse({ ...env, KH_RENEWAL_LEAD_HOURS: value }).success).toBe(false)
  expect(workerConfig.safeParse({}).success).toBe(false)
})

test('production rehearsal requires checkout paused and no relay configuration', () => {
  const env = {
    KH_STAGE: 'production',
    KH_MAIL_APPROVED: 'rehearsal',
    KH_PAUSED_CHECKOUTS: 'all',
    ORIGIN: 'https://www.katzenherz.ch',
    DATABASE_URL: 'postgres://postgres/kh',
    BETTER_AUTH_SECRET: 's'.repeat(32),
    S3_ENDPOINT: 'https://objects.example.invalid',
    ...Object.fromEntries(
      ['PRIVATE', 'PUBLIC', 'STAGED'].flatMap((s) => [
        ['S3_' + s + '_KEY', s],
        ['S3_' + s + '_SECRET', s.repeat(10)],
      ]),
    ),
  }
  for (const schema of [webConfig, workerConfig]) {
    expect(schema.safeParse(env).success).toBe(true)
    for (const change of [
      { KH_MAIL_APPROVED: '' },
      { KH_STAGE: 'staging' },
      { KH_PAUSED_CHECKOUTS: '' },
      { KH_MAIL_HOST: 'other' },
      { SMTP_HOST: 'mailpit' },
    ])
      expect(schema.safeParse({ ...env, ...change }).success).toBe(false)
  }
})
