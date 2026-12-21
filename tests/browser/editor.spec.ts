import { test, expect, type Page } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { login } from './login'
import postgres from 'postgres'
function operator(...args: string[]) {
  if (!process.env.DATABASE_URL?.match(/\/kh_test_[a-f0-9]{32}$/)) throw Error('Use pnpm e2e')
  execFileSync('pnpm', ['editor', ...args], { stdio: 'pipe' })
}
async function begin(page: Page) {
  await page.goto('/de/anmelden')
  await login(page, 'editor@example.test')
  await page.getByText('Gerät einrichten').click()
  return page.locator('code').innerText()
}
async function register(page: Page) {
  await page.getByText('Schlüssel registrieren').click()
  await expect(page.getByRole('status')).toContainText('Registriert')
}
async function verify(page: Page) {
  await page.getByText('Mit Sicherheitsschlüssel bestätigen').click()
  await expect(page).toHaveURL(/\/de\/admin$/)
}
async function device(page: Page) {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('WebAuthn.enable')
  const { authenticatorId } = await cdp.send('WebAuthn.addVirtualAuthenticator', {
    options: {
      protocol: 'ctap2',
      transport: 'internal',
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  })
  return async () => (await cdp.send('WebAuthn.getCredentials', { authenticatorId })).credentials[0]
}
test('F4 admin two supervised passkeys, rotation, replay, revocation and backup', async ({
  browser,
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'CDP virtual authenticators')
  test.setTimeout(90000)
  await page.setViewportSize({ width: 390, height: 844 })
  const firstKey = await device(page)
  const id = await begin(page)
  await page.getByText('Schlüssel registrieren').click()
  await expect(page.getByRole('alert')).toBeVisible()
  operator('enrol', id)
  await register(page)
  const original = await page.context().cookies()
  expect((await page.request.get('/de/admin')).status()).toBe(403)
  const assertion = page.waitForRequest(
    (r) => r.url().endsWith('/api/passkey') && r.postDataJSON().step === 'finish',
  )
  await verify(page)
  const stale = await browser.newContext()
  await stale.addCookies(original)
  expect((await stale.request.get('http://localhost:54173/de/admin')).status()).toBe(403)
  await stale.close()
  const second = await browser.newPage()
  await device(second)
  const session = await begin(second)
  const replay = await second.request.post('/api/passkey', {
    data: (await assertion).postDataJSON(),
    headers: { Origin: 'http://localhost:54173' },
  })
  expect(replay.status()).toBe(403)
  await page.locator('[name=session]').fill(session)
  await page.getByText('Registrierung erlauben').click()
  await expect(page.getByText('Freigabe erteilt')).toBeVisible()
  await register(second)
  await verify(second)
  await page.goto('/launch')
  await expect(page).toHaveURL(/\/de\/admin$/)
  const key = Buffer.from((await firstKey()).credentialId, 'base64').toString('base64url')
  operator('revoke', key)
  expect((await page.request.get('/de/admin')).status()).toBe(403)
  expect((await second.request.get('/de/admin')).status()).toBe(403)
  await begin(second)
  await verify(second)
  const sql = postgres(process.env.DATABASE_URL!)
  try {
    await sql`update staff set active=false`
    expect((await second.request.get('/de/admin')).status()).toBe(403)
  } finally {
    await sql`update staff set active=true`
    await sql.end()
  }
  await second.close()
})
