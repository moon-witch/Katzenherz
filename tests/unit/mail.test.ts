import { test, expect } from 'vitest'
import { mailpit } from '../../src/lib/server/supporters/mail'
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
