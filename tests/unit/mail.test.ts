import { test, expect } from 'vitest'
import { mailpit, contactMail, deliveryMail } from '../../src/lib/server/supporters/mail'
const staging = {
  KH_STAGE: 'staging',
  ORIGIN: 'https://stage.example.test',
  SMTP_HOST: 'mailpit',
  SMTP_PORT: '1025',
}
test('only staging HTTPS can use the internal sink', () => {
  expect(mailpit(staging)).toEqual({ host: 'mailpit', port: 1025 })
  expect(
    mailpit({ ORIGIN: 'http://localhost:5173', SMTP_HOST: '127.0.0.1', SMTP_PORT: 51025 }),
  ).toEqual({ host: '127.0.0.1', port: 51025 })
  for (const change of [
    { ORIGIN: 'http://stage.example.test' },
    { SMTP_HOST: 'smtp.example.test' },
    { SMTP_PORT: '25' },
    { KH_STAGE: undefined },
    { KH_STAGE: 'production' },
    { ORIGIN: 'https://stage.example.test/path' },
  ])
    expect(() => mailpit({ ...staging, ...change })).toThrow()
})

test('production destinations require explicit approval and an independent contact inbox', () => {
  const env = {
    KH_STAGE: 'production',
    ORIGIN: 'https://www.katzenherz.ch',
    KH_MAIL_HOST: 'smtp.example.org',
    KH_MAIL_USER: 'test',
    KH_MAIL_PASSWORD: 'dummy',
    KH_MAIL_FROM: 'sender@example.org',
    KH_CONTACT_INBOX: 'contact@example.org',
    KH_MAIL_APPROVED: 'yes',
  }
  expect(contactMail(env).to).toBe('contact@example.org')
  expect(deliveryMail(env, 'member@example.org').to).toBe('member@example.org')
  expect(contactMail({ ...env, ...staging }).to).toBe('contact@example.test')
  for (const change of [
    { KH_MAIL_APPROVED: '' },
    { KH_MAIL_APPROVED: 'rehearsal' },
    { KH_CONTACT_INBOX: '' },
    { KH_CONTACT_INBOX: 'fake@example.TEST' },
    { ORIGIN: 'https://elsewhere.example.org' },
    { KH_MAIL_PASSWORD: '' },
  ])
    expect(() => contactMail({ ...env, ...change })).toThrow()
})

test('invitations fail closed without a configured transport or launch approval', () => {
  const to = 'invite@example.org'
  expect(() => deliveryMail({}, to)).toThrow()
  expect(deliveryMail(staging, to)).toMatchObject({
    to,
    transport: { host: 'mailpit', port: 1025 },
  })
  expect(() =>
    deliveryMail(
      {
        ...staging,
        KH_STAGE: 'production',
        ORIGIN: 'https://www.katzenherz.ch',
        KH_MAIL_HOST: 'smtp.example.org',
        KH_MAIL_USER: 'test',
        KH_MAIL_PASSWORD: 'dummy',
        KH_MAIL_FROM: 'sender@example.org',
      },
      to,
    ),
  ).toThrow('Live delivery not configured')
})
