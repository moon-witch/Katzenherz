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
  const reader = await page.context().browser()!.newPage()
  const animal = '00000000-0000-4000-8000-000000000010'
  await reader.goto('/de/patenschaft/' + animal)
  await login(reader, crypto.randomUUID() + '@example.test')
  await reader.getByLabel('PayPal').check()
  await reader.locator('[name=consent]').check()
  await reader.getByText('Weiter →').click()
  const id = await reader.locator('code').innerText()
  execFileSync('pnpm', ['provider', id, 'paid'], { stdio: 'pipe' })
  const credential = await device(page)
  operator('enrol', await begin(page))
  await register(page)
  await verify(page)
  await capture('admin')
  page.setDefaultTimeout(7500)
  const panel = page.locator('#assistant')
  await page.locator('.launcher').click()
  await expect(panel).toBeVisible()
  await capture('assistant')
  await panel.getByLabel('Aufgabe', { exact: true }).fill('Update für Luna')
  await panel.getByLabel('Senden').click()
  await panel.getByRole('button', { name: /Luna · Athen/ }).click()
  const story = 'Luna geniesst heute die Sonne auf der Terrasse.'
  await panel.locator('[name=story]').fill(story)
  await panel.locator('[name=photo]').setInputFiles('static/photos/cali.webp')
  await panel.locator('[name=alt]').fill('Testbild einer Katze im Garten')
  await panel.locator('[name=rights]').check()
  await panel.getByLabel('Minimieren').click()
  await expect(panel).toBeHidden()
  await page.setViewportSize({ width: 1440, height: 960 })
  await page.locator('main nav a').nth(1).click()
  await page.locator('.launcher').click()
  await expect(panel.locator('[name=story]')).toHaveValue(story)
  await panel.getByText('Entwurf speichern und prüfen').click()
  const checks = panel.locator('form[action="?/review"] [type=checkbox]')
  await expect(checks).toHaveCount(9)
  for (const box of await checks.all()) await box.check()
  await panel.getByText('Zur Vorschau').click()
  await expect(panel.getByText('Empfänger prüfen')).toBeVisible()
  await capture('preview')
  await panel.getByText('Empfänger prüfen').click()
  await capture('confirm')
  await reader.goto('/de/mein-bereich')
  await expect(reader.getByText(story)).toHaveCount(0)
  await panel.getByText('Update für Paten freigeben').click()
  await expect(panel.getByText('Veröffentlicht', { exact: true })).toBeVisible()
  await reader.reload()
  await expect(reader.getByText(story)).toBeVisible()
  await reader.locator('a.cat').first().click()
  await reader.getByText('Privat fragen', { exact: true }).click()
  await reader.locator('textarea').fill('Wie geht es Luna heute?')
  await reader.getByText('Privat senden →').click()
  await expect(reader.getByText('Wie geht es Luna heute?')).toBeVisible()
  await page.goto('/launch')
  let calls = 0
  page.on('request', (req) => {
    if (req.url().includes('/api/admin/suggestions')) calls++
  })
  await panel.getByLabel('Aufgabe', { exact: true }).fill('Beantworte die nächste Frage')
  await panel.getByLabel('Senden').click()
  await panel.locator('[name=message]').fill('Luna ist heute sehr verspielt.')
  await panel.getByText('Antwort prüfen').click()
  await panel.locator('form[action="?/send"] [name=confirm]').check()
  await panel.getByText('Antwort privat senden').click()
  await expect(panel.locator('form[action="?/send"]')).toHaveCount(0)
  await reader.reload()
  await expect(reader.getByText('Luna ist heute sehr verspielt.')).toBeVisible()
  expect(calls).toBe(0)
  await reader.close()
  for (const path of [
    'katzen',
    'katzen/' + animal,
    'inhalte',
    'entwuerfe',
    'aktionen',
    'instagram',
    'seiten/verein',
    'offline',
    'posteingang',
    'beitraege',
    'verlauf',
    'gedenken/' + animal,
  ]) {
    const res = await page.goto('/de/admin/' + path)
    expect(res?.status(), path).toBe(200)
    await expect(page.locator('.launcher')).toHaveCount(1)
    await expect(page.locator('main .surface form[method=post]')).toHaveCount(0)
  }
  await page.goto('/launch')
  await expect(panel).toBeVisible()
  operator('revoke', Buffer.from((await credential()).credentialId, 'base64').toString('base64url'))
})
