import { test, expect, type Page } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { login } from './login'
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

test('workspace', async ({ page, browserName }) => {
  test.setTimeout(90000)
  async function capture(name: string) {
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 960 })
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({
        path:
          'docs/workspace-evidence/' +
          (process.env.BASELINE ? 'before' : 'after') +
          '-' +
          browserName +
          '-' +
          name +
          '-' +
          width +
          '.png',
      })
    }
  }
  await page.goto('/de/anmelden')
  await login(page, crypto.randomUUID() + '@example.test')
  await expect(page).toHaveURL(/mein-bereich$/)
  await expect(page.getByRole('link', { name: 'Mein Bereich, angemeldet' })).toBeVisible()
  await expect(page.locator('main nav a')).toHaveCount(4)
  await capture('member')
  for (const lang of ['el', 'de-CH', 'en', 'de']) {
    await page.goto('/' + lang + '/mein-bereich')
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 844 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    }
  }

  if (browserName !== 'chromium') return
  await page.goto('/de/anmelden')
  await page.locator('[name=logout]').click()
  await page.waitForURL('**/de')
  await device(page)
  operator('enrol', await begin(page))
  await register(page)
  await verify(page)
  await capture('admin')
})
