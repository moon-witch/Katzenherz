import { execFileSync } from 'node:child_process'
import { expect, test } from 'vitest'
import { loginMail } from '../../src/lib/server/auth/login-mail'
import { mailpit } from '../../src/lib/server/supporters/mail'

const stage = {
  KH_STAGE: 'staging',
  ORIGIN: 'https://katzenherz-staging.moonwitch.art',
  SMTP_HOST: 'mailpit',
  SMTP_PORT: '1025',
}
const relay = { ...stage, KH_OTP_SMTP_USER: 'login@example.test', KH_OTP_SMTP_PASSWORD: 'example' }
test('STRATO login mail uses a single supplied recipient and the configured sender', () => {
  for (const recipient of ['first@example.org', 'second+signup@example.org']) {
    const selected = loginMail(relay, recipient)
    expect(selected.to).toBe(recipient)
    expect(selected.from).toEqual({ name: 'KatzenHerz', address: relay.KH_OTP_SMTP_USER })
    expect(selected.transport).toMatchObject({
      host: 'smtp.strato.de',
      port: 465,
      secure: true,
      auth: { user: relay.KH_OTP_SMTP_USER, pass: relay.KH_OTP_SMTP_PASSWORD },
    })
  }
  expect(loginMail(relay, 'test@example.test').transport).toEqual(mailpit(stage))
  expect(mailpit(relay)).toEqual(mailpit(stage))
  expect(() => loginMail(relay, 'first@example.org,second@example.org')).toThrow('Invalid')
})
test('unconfigured or local use remains isolated and broken relay settings fail closed', () => {
  const recipient = 'first@example.org'
  expect(loginMail(stage, recipient).transport).toEqual(mailpit(stage))
  const local = {
    ...relay,
    KH_STAGE: undefined,
    ORIGIN: 'http://localhost:5173',
    SMTP_HOST: '127.0.0.1',
    SMTP_PORT: '51025',
  }
  expect(loginMail(local, recipient).transport).toEqual(mailpit(local))
  expect(
    loginMail({ ...relay, ORIGIN: 'https://other.example.test' }, recipient).transport,
  ).toEqual(mailpit(stage))
  for (const change of [
    { KH_OTP_SMTP_PASSWORD: '' },
    { KH_OTP_SMTP_USER: '' },
    { KH_OTP_SMTP_USER: 'bad' },
  ]) {
    expect(() => loginMail({ ...relay, ...change }, recipient)).toThrow('Incomplete')
  }
})
test('only the staging web container can opt into SMTP for codes', () => {
  const compose = (...args: string[]) =>
    execFileSync(
      process.execPath,
      ['ops/staging-runtime.mjs', 'run', 'a'.repeat(24), 'b'.repeat(24), 'c'.repeat(40), ...args],
      { encoding: 'utf8' },
    )
  expect(compose()).not.toContain('KH_OTP_')
  expect(compose('--login-relay')).not.toContain('OPENAI_API_KEY')
  const [web, worker] = compose('--login-relay', '--assistant').split('  worker:')
  expect(web).toContain('OPENAI_API_KEY: ${OPENAI_API_KEY}')
  expect(worker).not.toContain('OPENAI_API_KEY')
  for (const key of Object.keys(relay).filter((k) => k.startsWith('KH_OTP_')))
    expect(web).toContain(key + ': ${' + key + '}')
  expect(worker).not.toContain('KH_OTP_')
})

test('live donor mail requires the production binding and a single recipient', () => {
  const env = {
    KH_STAGE: 'production',
    KH_MAIL_APPROVED: 'yes',
    ORIGIN: 'https://www.katzenherz.ch',
    KH_MAIL_HOST: 'smtp.example.org',
    KH_MAIL_FROM: 'team@example.org',
    KH_MAIL_USER: 'test',
    KH_MAIL_PASSWORD: 'example',
  }
  for (const approval of [undefined, 'no', 'rehearsal'])
    expect(() => loginMail({ ...env, KH_MAIL_APPROVED: approval }, 'member@example.org')).toThrow()
  expect(loginMail(env, 'member@example.org').transport).toMatchObject({
    host: env.KH_MAIL_HOST,
    secure: true,
    port: 465,
  })
  expect(() => loginMail({ ...env, KH_MAIL_PASSWORD: '' }, 'member@example.org')).toThrow()
  expect(() => loginMail(env, 'member@example.org,other@example.org')).toThrow()
  expect(loginMail({ ...env, ...stage }, 'member@example.org').transport).toEqual(mailpit(stage))
})
