import { expandSections } from './journeys/sections'
import { inspectLayout } from './journeys/responsive'
import { test, expect, type Page, type TestInfo } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { association, sections } from '../../src/lib/association'
import { importJourney } from './journeys/imports'
import { offlineJourney } from './journeys/offline'
import { sharedPhone } from './journeys/shared'
import { login, advanceLoginWindow } from './login'
import postgres from 'postgres'
import { queueReminder } from './journeys/renewals'
import sharp from 'sharp'
function operator(...args: string[]) {
  if (!process.env.DATABASE_URL?.match(/\/kh_test_[a-f0-9]{32}$/)) throw Error('Use pnpm e2e')
  execFileSync('pnpm', ['editor', ...args], { stdio: 'pipe' })
}
async function begin(page: Page) {
  await page.goto('/de/anmelden')
  await advanceLoginWindow('editor@example.test')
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
// The long regression journey checks all individual fields and approval controls.
async function preferDetailedFields(page: Page) {
  const details = page.getByRole('button', { name: 'Felder im Detail', exact: true })
  // Exercise deliberate German fallback and manually supplied translations in this journey.
  await page.addLocatorHandler(details, async () => {
    await details.click()
    const automatic = page.getByRole('checkbox', { name: /Automatisch übersetzen/ })
    if (await automatic.isVisible()) await automatic.uncheck()
  })
}
async function openTask(page: Page, path: string) {
  await page.goto(path + (path.includes('?') ? '&' : '?') + 'assistant=1')
  await expect(page.locator('.taskcard')).toHaveAttribute('data-path', /admin/)
}
async function current(page: Page) {
  return (await page.locator('.taskcard').getAttribute('data-path'))!
}
async function outcome(page: Page) {
  const original = page.url()
  const [result] = await Promise.all([
    page.waitForEvent('popup'),
    page.getByText('Ergebnis ansehen').click(),
  ])
  await result.waitForLoadState()
  expect(page.url()).toBe(original)
  const destination = result.url()
  await result.close()
  await page.goto(destination)
}
async function pageJourney(page: Page, visitor: Page) {
  const base = '/de/admin/seiten/'
  const headers = { Origin: new URL(page.url()).origin, Accept: 'text/html' }
  const send = async (path: string, step: string, form: Record<string, string>) =>
    (await page.request.post(path + '?/' + step, { headers, form, maxRedirects: 0 })).status()
  const propose = async (text: string) => {
    await page.locator('[name=field1]').fill(text)
    await page.getByText('Als Entwurf senden').click()
    await expect(page.locator('.reply')).toContainText(text)
  }
  const approve = async () => {
    const checks = page.locator('form[action="?/review"] [type=checkbox]')
    await expect(checks).toHaveCount(1)
    for (const box of await checks.all()) await box.check()
    await page.getByText('Zur Vorschau', { exact: true }).click()
    await expect(page.locator('[name=approval]')).toHaveCount(1)
    return {
      version: await page.locator('form[action="?/publish"] [name=version]').inputValue(),
      approval: await page.locator('[name=approval]').inputValue(),
      confirm: 'yes',
    }
  }
  await page.locator('.launcher').click()
  await page.getByText('Webseite ändern').click()
  await page
    .locator('#assistant .line')
    .getByText('Über uns', { exact: true })
    .or(page.locator('#assistant .line').filter({ hasText: 'Über uns' }))
    .first()
    .click()
  const about = base + 'verein'
  expect((await visitor.request.get(about)).status()).toBe(403)
  const endpoint = '/api/admin/suggestions'
  expect((await visitor.request.post(endpoint)).status()).toBe(403)
  await page.getByText('KI-Hilfe für die Einleitung', { exact: false }).click()
  const field = page.locator('[name=field1]')
  await field.fill('Eigener Text')
  const ask = page.getByText('Notizen an OpenAI senden')
  const notes = page.getByLabel('Notizen für OpenAI')
  await notes.fill('Fehler simulieren')
  await ask.click()
  await expect(page.getByRole('alert')).toContainText('Kein Vorschlag')
  await expect(field).toHaveValue('Eigener Text')
  await notes.fill('Tierschutz')
  await ask.click()
  await expect(page.getByText('Ein sicherer Platz für Katzen.')).toBeVisible()
  await expect(field).toHaveValue('Eigener Text')
  await page.getByText('Einleitung durch Vorschlag ersetzen').click()
  await expect(field).toHaveValue('Ein sicherer Platz für Katzen.')
  await expect(page.locator('.reply')).toHaveCount(0)
  const ledger = postgres(process.env.DATABASE_URL!)
  try {
    const rows =
      await ledger`select state,"inputTokens","outputTokens" from editorial_suggestions order by created`
    expect(Array.from(rows)).toEqual([
      { state: 'failed', inputTokens: null, outputTokens: null },
      { state: 'generated', inputTokens: 22, outputTokens: 8 },
    ])
  } finally {
    await ledger.end()
  }
  await propose('Deutscher Entwurf')
  await page.getByText('Zur Website →').click()
  await expect(page).toHaveURL(/\/de$/)
  await page.getByRole('link', { name: 'Mein Bereich, angemeldet' }).click()
  await expect(page).toHaveURL(/\/de\/admin$/)
  await page.goto('/launch')
  await expect(page.locator('.reply')).toContainText('Deutscher Entwurf')
  await expect(page.locator('[name=el]')).toHaveValue('fallback')
  const stale = await approve()
  await expect(page.getByRole('link', { name: 'Vorschau der Seite öffnen ↗' })).toBeVisible()
  await page.getByText('Zurück zum Gespräch').click()
  await propose('Zweiter Entwurf')
  expect(await send(about, 'publish', stale)).toBe(409)
  const discard = page.getByText('Entwurf verwerfen', { exact: true })
  await discard.click()
  const decision = page.locator('dialog.decision')
  await expect(decision.getByText('Abbrechen')).toBeFocused()
  if (process.env.KH_DETAIL_CAPTURE)
    await page.screenshot({ path: '.local/confirm.png', animations: 'disabled' })
  await decision.evaluate(async (panel) => {
    await Promise.allSettled(panel.getAnimations().map((animation) => animation.finished))
  })
  const anchor = (await discard.boundingBox())!
  const overlay = (await decision.boundingBox())!
  expect(
    Math.min(
      Math.abs(overlay.y + overlay.height - anchor.y),
      Math.abs(anchor.y + anchor.height - overlay.y),
    ),
  ).toBeLessThan(12)
  await page.keyboard.press('Escape')
  await expect(discard).toBeFocused()
  await expect(page.locator('.reply')).toHaveCount(1)
  await discard.click()
  await decision.getByText('Verwerfen', { exact: true }).click()
  await expect(page.locator('.reply')).toHaveCount(0)
  const publicSection = (section: string) => (section === 'arbeit' ? '#arbeit' : '/' + section)
  for (const section of sections) {
    const path = base + section
    await openTask(page, path + '?lang=en')
    await propose('Public text for ' + section)
    const preview = await visitor.request.get('/en' + publicSection(section))
    expect(preview.status()).toBe(200)
    expect(await preview.text()).not.toContain('Public text for')
  }
  for (const section of sections) {
    const path = base + section
    await openTask(page, path)
    const text = 'Public text for ' + section
    await expect(page.locator('.reply')).toContainText(text)
    const version = await page.locator('form[action="?/review"] [name=version]').inputValue()
    expect(await send(path, 'review', { version, public: 'yes' })).toBe(422)
    expect(await send(path, 'publish', { version, confirm: 'yes' })).toBe(409)
    const ready = await approve()
    await expect(page.locator('.taskcard section.paper')).toContainText(text)
    expect(
      (await visitor.request.post(path + '?/publish', { headers, form: ready })).status(),
    ).toBe(403)
    if (section === 'verein') expect(await send(base + 'arbeit', 'publish', ready)).toBe(409)
    await page.locator('.final button').click()
    await outcome(page)
    await expect(page).toHaveURL(new RegExp('/de' + publicSection(section) + '$'))
    expect(await page.locator('main').innerText()).not.toContain(text)
    await visitor.goto('/en' + publicSection(section))
    await expect(visitor.locator('main')).toContainText(text)
    expect(await send(path, 'publish', ready)).toBe(409)
  }
  await visitor.goto('/en')
  await expect(visitor.locator('main')).toContainText('Public text for verein')
  const db = postgres(process.env.DATABASE_URL!)
  try {
    expect(await db`select version from published_pages`).toHaveLength(5)
    expect(await db`select target from audit where action='page-publish'`).toHaveLength(5)
    await expect(
      db`update page_revisions set approval=null where published is not null`,
    ).rejects.toThrow()
  } finally {
    await db.end()
  }
  await openTask(page, about)
  await propose('Das neue Original')
  await approve()
  const publish = async () => {
    await page.locator('.final button').click()
    await outcome(page)
    await expect(page).toHaveURL(/\/de\/verein$/)
  }
  await publish()
  await visitor.goto('/el/verein')
  await expect(visitor.locator('main small')).toHaveText('Στα γερμανικά')
  await expect(visitor.locator('main p').first()).toHaveAttribute('lang', 'de')
  await expect(visitor.locator('main')).toContainText('Das neue Original')
  await expect(visitor.locator('header nav')).toContainText('Οι γάτες μας')
  for (const lang of ['en', 'el', 'de-CH'] as const) {
    await openTask(page, about + '?lang=' + lang)
    if (lang !== 'en') await page.getByText('Zurück zum Gespräch').click()
    for (const [i, value] of association[lang].verein.entries())
      await page.locator('[name=field' + i + ']').fill(value)
    await page.getByText('Als Entwurf senden').click()
    await expect(page.locator('.taskcard')).toHaveAttribute('data-path', /\/seiten\/verein$/)
  }
  await approve()
  await publish()
  await visitor.reload()
  await expect(visitor.locator('main p').first()).toHaveAttribute('lang', 'el')
  await expect(visitor.locator('main')).toContainText(association.el.verein[1])
}
test('F4 admin two supervised passkeys, rotation, replay, revocation and backup', async ({
  browser,
  page,
  browserName,
}, info) => {
  test.skip(browserName !== 'chromium', 'CDP virtual authenticators')
  page.setDefaultTimeout(7500)
  test.setTimeout(210000)
  await page.setViewportSize({ width: 390, height: 844 })
  await preferDetailedFields(page)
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
  await preferDetailedFields(second)
  const backupKey = await device(second)
  const session = await begin(second)
  const replay = await second.request.post('/api/passkey', {
    data: (await assertion).postDataJSON(),
    headers: { Origin: 'http://localhost:54173' },
  })
  expect(replay.status()).toBe(403)
  await page.locator('.launcher').click()
  await page.getByText('Alle Aufgabenbereiche').click()
  await page.getByRole('button', { name: 'Geräte & Offline' }).click()
  await page.getByText('Zweites Gerät einrichten').click()
  await page.locator('[name=session]').fill(session)
  await page.getByText('Registrierung erlauben').click()
  await expect(page.getByText('Freigabe erteilt')).toBeVisible()
  await expect(page.locator('.receipt').last()).toContainText('Gerät bestätigt')
  await register(second)
  await verify(second)
  await page.goto('/launch')
  await expect(page).toHaveURL('/de/admin?assistant=1')
  await expect(page.locator('#assistant')).toBeVisible()
  await expect(page.locator('h1')).toContainText('Heute')
  await page.goto('/de/admin/offline?assistant=1')
  await expect(page.getByRole('status')).toContainText('Bereit')
  const captureOffline = async (name: string) => {
    for (const width of [1440, 320, 768, 1024, 390]) {
      await page.setViewportSize({ width, height: width === 1440 ? 960 : 844 })
      await page.evaluate(() => document.fonts.ready)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      if ([1440, 390].includes(width))
        await page.screenshot({ path: info.outputPath(name + width + '.png') })
    }
  }
  await captureOffline('offline')
  await page.evaluate(() => {
    Object.defineProperty(navigator.storage, 'estimate', {
      value: async () => ({ quota: 50, usage: 49 }),
    })
  })
  await page.locator('[name=note]').fill('Speichertest')
  await page.getByText('Auf diesem Gerät speichern', { exact: true }).click()
  await expect(page.getByRole('status')).toContainText('Zu wenig Speicher')
  await expect(page.locator('[name=note]')).toHaveValue('Speichertest')
  await page.context().setOffline(true)
  try {
    await page.goto('/launch')
    await captureOffline('locked')
    const note = 'Vertraulicher Offline-Entwurf'
    await page.locator('[name=note]').fill(note)
    await page
      .locator('[name=media]')
      .setInputFiles([{ name: 'test.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('local') }])
    await page.getByRole('button', { name: 'Auf diesem Gerät speichern' }).click()
    await expect(page.getByRole('status')).toContainText('Auf diesem Gerät gespeichert')
    const reopened = await page.context().newPage()
    await reopened.goto('/launch')
    await expect(reopened.getByRole('status')).toContainText('1 ausstehend')
    expect(await reopened.content()).not.toContain(note)
    await expect(reopened.locator('textarea')).toHaveValue('')
    await reopened.close()
  } finally {
    await page.context().setOffline(false)
  }
  await page.goto('/de/admin/offline?assistant=1')
  await expect(page.locator('[name=note]')).toHaveValue('Vertraulicher Offline-Entwurf')
  await expect(page.locator('.queue')).toContainText('Foto')
  await captureOffline('recovered')
  await second.goto('/de/admin/offline?assistant=1')
  await expect(second.getByRole('status')).toContainText('Bereit')
  await expect(second.locator('[name=note]')).toHaveValue('')
  await page.getByText('Neue Notiz', { exact: true }).click()
  await expect(page.locator('[name=note]')).toHaveValue('')
  await page.getByText('Entwurf öffnen').click()
  await expect(page.locator('[name=note]')).toHaveValue('Vertraulicher Offline-Entwurf')
  await page.getByText('Lokal verwerfen').click()
  await page.locator('.decision').getByText('Abbrechen').click()
  await expect(page.locator('.queue')).toHaveCount(1)
  await page.getByText('Lokal verwerfen').click()
  await page.locator('.decision').getByText('Verwerfen', { exact: true }).click()
  await expect(page.locator('.queue')).toHaveCount(0)
  await page.goto('/de/admin/seiten/arbeit?lang=el&assistant=1')
  await page.getByText('Zur Website →').click()
  await expect(page).toHaveURL(/\/de$/)
  await page.getByRole('link', { name: 'Mein Bereich, angemeldet' }).click()
  await expect(page).toHaveURL(/\/de\/admin$/)
  const cold = await page.request.get('/launch', { maxRedirects: 0 })
  expect(cold.headers().location).toBe('/de/admin/seiten/arbeit?lang=el&assistant=1')
  expect(cold.headers()['cache-control']).toContain('no-store')
  await page.goto('/de/helfen')
  await expect(page).toHaveURL(/\/de\/helfen$/)
  const key = Buffer.from((await firstKey()).credentialId, 'base64').toString('base64url')
  operator('revoke', key)
  const denied = page.waitForResponse(
    (r) => r.request().isNavigationRequest() && new URL(r.url()).pathname === '/de/admin',
  )
  await page.getByRole('link', { name: 'Mein Bereich, angemeldet' }).click()
  expect((await denied).status()).toBe(403)
  await expect(page.locator('form[action="?/propose"]')).toHaveCount(0)
  await page.goto('/launch')
  await expect(page).toHaveURL(/\/de$/)
  await expect(page.locator('header a[href*="/admin"]')).toHaveCount(0)
  expect((await page.request.get('/de/admin')).status()).toBe(403)
  expect((await second.request.get('/de/admin')).status()).toBe(403)
  await begin(second)
  await verify(second)
  const sql = postgres(process.env.DATABASE_URL!)
  try {
    await sql`update elevated set verified=now()-interval '9 hours'`
    const pending = await second.request.get('/launch', { maxRedirects: 0 })
    expect(pending.headers().location).toBe('/de/anmelden')
    await sql`update elevated set verified=now()`
    expect((await second.request.get('/de/admin')).status()).toBe(200)
    await second.goto('/de/admin/seiten/verein?assistant=1')
    await second.locator('[name=field1]').fill('Withdrawal test')
    operator('suspend')
    await second.evaluate(() => window.dispatchEvent(new Event('focus')))
    await expect(second).toHaveURL(/\/de$/)
    await expect(second.locator('[name=field1]')).toHaveCount(0)
    await second.goBack()
    await expect(second.locator('[name=session]')).toHaveCount(0)
    expect(
      (
        await second.request.post('/de/admin/seiten/verein?/propose', {
          headers: { Origin: 'http://localhost:54173' },
          form: { field1: 'stale' },
        })
      ).status(),
    ).toBe(403)
    expect((await second.request.get('/launch', { maxRedirects: 0 })).headers().location).toBe(
      '/de',
    )
    await sql`update staff set active=true`
    expect(
      await sql`select id from sessions where "userId" in(select "userId" from staff)`,
    ).toHaveLength(0)
    expect((await second.request.get('/de/admin')).status()).toBe(403)
  } finally {
    await sql`update staff set active=true`
    await sql.end()
  }
  operator('revoke', Buffer.from((await backupKey()).credentialId, 'base64').toString('base64url'))
  await second.close()
})
async function review(page: Page) {
  await expect(page.getByRole('heading', { name: 'Prüfung', exact: true })).toBeVisible()
  const checks = page.locator('form input[type=checkbox]')
  await expect(checks).toHaveCount(1)
  {
    await expect(checks).not.toBeChecked()
    await expect(checks).toHaveAccessibleName(/Alles ist korrekt/)
    await expect(checks).toHaveAttribute('required', '')
  }
  for (const box of await checks.all()) await box.check()
  await page
    .getByText((await current(page)).includes('/katzen/') ? 'Zur Freigabe' : 'Zur Vorschau', {
      exact: true,
    })
    .click()
  await expect(page.locator('.taskcard')).toHaveAttribute('data-path', /step=preview/)
  if ((await current(page)).includes('/entwuerfe/'))
    await expect(page.getByText('Empfänger prüfen')).toBeVisible()
  else await expect(page.locator('.final button')).toBeVisible()
}
test('W1 D2 V4 D8 D3 D7 S1 S3 profile → favourite → sponsorship → private updates', async ({
  browser,
  page,
}, info) => {
  page.setDefaultTimeout(7500)
  test.setTimeout(210000)
  const capture = async (name: string) => {
    for (const width of [1440, 320, 768, 1024, 390]) {
      await page.setViewportSize({ width, height: width === 1440 ? 960 : 844 })
      await page.evaluate(() => {
        window.scrollTo(0, 0)
        return document.fonts.ready
      })
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        name + ' width ' + width,
      ).toBe(width)
      if ([390, 1440].includes(width))
        await page.screenshot({
          animations: 'disabled',
          path: info.outputPath(name + width + '.png'),
        })
    }
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await preferDetailedFields(page)
  const signingKey = await device(page)
  const id = await begin(page)
  operator('enrol', id)
  await register(page)
  await verify(page)
  await capture('adminEmpty')
  await page.goto('/de/admin/entwuerfe')
  await capture('tasksEmpty')
  await page.goto('/de/admin')
  const reader = await browser.newPage()
  await test.step('W1 guided page edits, stale review and independent public releases', () =>
    pageJourney(page, reader))
  await reader.close()
  await openTask(page, '/de/admin/katzen')
  await expect(page.getByText('Neue Katze anlegen →')).toBeVisible()
  await capture('animals')
  await page.getByText('Neue Katze anlegen →').click()
  const profileSections = page.locator('.edit-sections .form-section')
  await expect(profileSections).toHaveCount(5)
  await expect(page.locator('.edit-sections .form-section[open]')).toHaveCount(0)
  await page.getByRole('button', { name: 'Entwurf speichern und prüfen', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Standort', exact: true })).toBeFocused()
  await expect(page.getByText('Bitte wähle einen Standort.')).toBeVisible()
  await expect(page.locator('.edit-sections .form-section[open]')).toHaveCount(1)
  await expandSections(page)
  await page.locator('[name=name]').fill('Elio')
  await page.getByRole('button', { name: 'Standort', exact: true }).click()
  await page.getByRole('button', { name: 'Patras', exact: true }).click()
  await page.getByRole('button', { name: 'Persönlichkeit', exact: true }).click()
  await page.getByRole('button', { name: 'Neugierig', exact: true }).click()
  await page.locator('[name=caregiver]').fill('Testteam Patras')
  await page.locator('[name=story]').fill('Elio schläft gerne am Fenster.')
  await page.locator('[name=alt]').fill('Synthetische Farbfläche')
  await expect(page.locator('[name=rights]')).toBeHidden()
  await page.locator('[name=available]').check()
  await expect(page.locator('[name=featured]')).toHaveCount(0)
  await capture('edit')
  const upload = page.locator('[name=photo]')
  await upload.setInputFiles({
    name: 'invalid.jpeg',
    mimeType: 'image/jpeg',
    buffer: Buffer.from('not an image'),
  })
  await page.getByText('Entwurf speichern und prüfen').click()
  await expect(page.getByRole('alert')).toContainText('Foto prüfen')
  const sample =
    process.env.KH_VISUAL === '1' || process.env.KH_CAT_CAPTURE
      ? sharp('static/photos/pirate.webp')
      : sharp({ create: { width: 1250, height: 800, channels: 3, background: '#edb992' } })
  const photo = await sample.resize(1250).withMetadata().jpeg().toBuffer()
  await upload.setInputFiles({ name: 'test.jpg', mimeType: 'image/jpeg', buffer: photo })
  await page.getByText('Weitere Fotos · optional').click()
  for (const [i, scene] of [
    'static/photos/dora.webp',
    'docs/design/assets/website/animals/pirate/c68a0453-1a50-45d1-8d1f-117fb53a64fc.jpg',
  ].entries()) {
    const buffer =
      process.env.KH_VISUAL === '1'
        ? await sharp(scene).rotate().resize(1250).jpeg().toBuffer()
        : photo
    await page
      .locator('[name=extra' + i + ']')
      .setInputFiles({ name: 'shot.jpg', mimeType: 'image/jpeg', buffer })
    await page.locator('[name=description' + i + ']').fill('Elio · ' + (i + 2))
  }
  await page.locator('[name=rights]').check()
  await page.getByText('Entwurf speichern und prüfen').click()
  await expect(page.locator('.taskcard')).toHaveAttribute('data-path', /step=review/)
  if (process.env.KH_VISUAL !== '1' && !process.env.KH_CAT_CAPTURE)
    await expect(page.locator('[name=reviewCoat] option:checked')).toContainText('Rot / Creme')
  const coatChoice = page.locator('[name=reviewCoat]')
  const inspect = page.getByRole('button', { name: 'Zustimmen und mit Kai prüfen' })
  const versionBefore = await page.locator('form[action="?/review"] [name=version]').inputValue()
  const sendCoat = (data: unknown) =>
    page.request.post('/api/admin/coat', { data, headers: { Origin: new URL(page.url()).origin } })
  expect((await sendCoat({ version: versionBefore, consent: false })).status()).toBe(400)
  expect(
    (
      await sendCoat({ version: versionBefore, consent: true, asset: crypto.randomUUID() })
    ).status(),
  ).toBe(400)
  const firstCoat = page.waitForResponse((r) => r.url().endsWith('/api/admin/coat'))
  await inspect.click()
  expect(await (await firstCoat).json()).toEqual({ coat: 'tabby', count: 3, cached: false })
  await expect(coatChoice).toHaveValue('tabby')
  await coatChoice.selectOption('grey')
  const edit = (await current(page)).split('?')[0]
  const animal = edit.split('/').pop()!
  const live = '/de/katzen/' + animal
  const visitor = await browser.newPage()
  expect(
    (
      await visitor.request.post('/api/admin/coat', {
        data: { version: versionBefore, consent: true },
        headers: { Origin: new URL(page.url()).origin },
      })
    ).status(),
  ).toBe(403)
  const previewImage = await page
    .locator('.taskcard .shots img[src*="preview=1"]')
    .first()
    .getAttribute('src')
  const extras = page.locator('main figure img')
  await expect(extras).toHaveCount(2)
  for (const image of await extras.all()) {
    const src = (await image.getAttribute('src'))!
    expect((await page.request.get(src)).status()).toBe(200)
    expect((await visitor.request.get(src)).status()).toBe(404)
  }
  expect((await visitor.request.get(live)).status()).toBe(404)
  expect(
    (await visitor.request.get(previewImage!, { headers: { Range: 'bytes=0-5' } })).status(),
  ).toBe(404)
  expect((await visitor.request.get(edit)).status()).toBe(403)
  expect(
    (await visitor.request.post(edit + '?/publish', { form: { confirm: 'publish' } })).status(),
  ).toBe(403)
  expect((await visitor.request.get('/de/katzen?q=Elio')).status()).toBe(200)
  const unconfirmed = await page
    .locator('form[action="?/review"]')
    .evaluate(
      (form) => Object.fromEntries(new FormData(form as HTMLFormElement)) as Record<string, string>,
    )
  expect(
    (
      await page.request.post(edit + '?/review', {
        form: unconfirmed,
        headers: { Origin: new URL(page.url()).origin, Accept: 'text/html' },
        maxRedirects: 0,
      })
    ).status(),
  ).toBe(400)
  await capture('review')
  const greekPreview = await page.context().newPage()
  await greekPreview.goto(
    (await page.getByRole('link', { name: /Vorschau der Seite öffnen/ }).getAttribute('href'))!,
  )
  await greekPreview
    .getByRole('navigation', { name: 'Vorschausprache' })
    .locator('[href*="lang=el"]')
    .click()
  await expect(greekPreview.locator('article')).toContainText('Στα γερμανικά')
  await greekPreview.close()
  await review(page)
  await expect(page.getByText('Fellfarbe · Grau')).toBeVisible()
  await capture('preview')
  const stale = await page.context().newPage()
  await preferDetailedFields(stale)
  await openTask(stale, edit)
  await expandSections(stale)
  await stale.locator('[name=story]').fill('Elio spielt am Fenster.')
  await stale.locator('.taskcard .versions summary').filter({ hasText: 'English' }).click()
  await stale.locator('[name=en-story]').fill('Elio plays by the window.')
  await stale.locator('[name=en-alt]').fill('Synthetic colour sample')
  await expect(stale.locator('[name=rights]')).toBeHidden()
  await stale.getByText('Entwurf speichern und prüfen').click()
  await expect(stale.locator('.taskcard')).toHaveAttribute('data-path', /step=review/)
  await page.locator('.final button').click()
  await expect(page.getByRole('alert')).toContainText('veraltet')
  expect((await visitor.request.get(live)).status()).toBe(404)
  await stale.close()
  await page.goto(edit + '?step=review')
  const publicPreview = await page.context().newPage()
  await publicPreview.goto(
    (await page.getByRole('link', { name: /Vorschau der Seite öffnen/ }).getAttribute('href'))!,
  )
  await publicPreview
    .getByRole('navigation', { name: 'Vorschausprache' })
    .locator('[href*="lang=en"]')
    .click()
  await expect(publicPreview.locator('article')).toContainText('Elio plays by the window.')
  await publicPreview.close()
  expect((await sendCoat({ version: versionBefore, consent: true })).status()).toBe(409)
  await coatChoice.selectOption('ginger')
  const repeatCoat = page.waitForResponse((r) => r.url().endsWith('/api/admin/coat'))
  await inspect.click()
  expect(await (await repeatCoat).json()).toEqual({ coat: 'tabby', count: 3, cached: true })
  await expect(coatChoice).toHaveValue('ginger')
  await expect(page.locator('.coat-suggestion')).toContainText('Gespeicherte Auswertung')
  await review(page)
  const version = await page.locator('[name=version]').inputValue()
  const approval = await page.locator('[name=approval]').inputValue()
  await page.locator('.final button').click()
  await outcome(page)
  await expect(page).toHaveURL(new RegExp(live + '$'))
  await expect(page.locator('article')).toContainText('Elio spielt am Fenster.')
  await visitor.goto('/de/katzen?q=Elio&color=ginger')
  await expect(visitor.locator('#cat-' + animal)).toBeVisible()
  await capture('profile')
  await page.goto('/de/admin/katzen')
  await page.locator('.animal').filter({ hasText: 'Elio' }).click()
  await expect(page).toHaveURL(new RegExp(edit + '$'))
  const details = page.locator('.dossier')
  await expect(details).toContainText('Testteam Patras')
  await expect(details).toContainText('Neugierig')
  await expect(details.locator('.rail button')).toHaveCount(3)
  await expect(details.locator('form')).toHaveCount(0)
  const detailPhoto = page.locator('.surface .record img')
  await expect(detailPhoto).toHaveAttribute('src', /^\/api\/media\/[^?]+\?w=1200$/)
  await expect
    .poll(() => detailPhoto.evaluate((img) => (img as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0)
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: width === 1440 ? 960 : 844 })
    await page.evaluate(() => document.fonts.ready)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    if (process.env.KH_CAT_CAPTURE)
      await page.screenshot({
        path: '.local/record' + width + '.png',
        fullPage: true,
        animations: 'disabled',
      })
  }
  await details.getByRole('button', { name: 'Foto 2' }).click()
  await expect(detailPhoto).toHaveAttribute('alt', 'Elio · 2')
  await detailPhoto.evaluate((img) => (img as HTMLImageElement).decode())
  await details.getByLabel('Sprache').selectOption('en')
  await expect(details).toContainText('Elio plays by the window.')
  await details.getByLabel('Sprache').selectOption('el')
  await expect(details).toContainText('deutsche Fassung')
  await page.setViewportSize({ width: 1440, height: 960 })
  await page.goto(live)
  const again = await page.request.post(edit + '?/publish', {
    form: { version, approval, confirm: 'publish' },
    headers: { Origin: new URL(page.url()).origin, Accept: 'text/html' },
    maxRedirects: 0,
  })
  expect(again.status()).toBe(303)
  const sql = postgres(process.env.DATABASE_URL!)
  try {
    const rows =
      await sql`select r.asset from profile_publications r join profiles p on p.id=r.revision join audit a on a.target=p.id::text and a.action='profile-published' where p."animalId"=${animal}`
    expect(rows).toHaveLength(1)
    expect((await visitor.request.get('/api/media/' + rows[0].asset)).status()).toBe(404)
  } finally {
    await sql.end()
  }
  await visitor.goto('/en/katzen/' + animal)
  await expect(visitor.locator('article')).toContainText('Elio plays by the window.')
  await expect(visitor.locator('article .picture img')).toHaveAttribute(
    'alt',
    'Synthetic colour sample',
  )
  await visitor.goto('/el/katzen/' + animal)
  await expect(visitor.locator('article')).toContainText('Στα γερμανικά')
  await visitor.goto(live)
  const image = await visitor.locator('article .picture img').getAttribute('src')
  const rail = visitor.locator('.strip button')
  await expect(rail).toHaveCount(3)
  await rail.nth(1).click()
  await expect(rail.nth(1)).toHaveAttribute('aria-pressed', 'true')
  const mainPhoto = visitor.locator('article .picture img')
  await expect(mainPhoto).toHaveAttribute('alt', 'Elio · 2')
  const extra = (await mainPhoto.getAttribute('src'))!
  expect((await visitor.request.get(extra)).status()).toBe(200)
  expect((await visitor.request.get(image + '&shot=3')).status()).toBe(404)
  await rail.first().click()
  const published = await visitor.request.get(image!)
  expect(published.status()).toBe(200)
  expect(await sharp(await published.body()).metadata()).toMatchObject({
    format: 'webp',
    width: 1200,
  })
  expect((await sharp(await published.body()).metadata()).exif).toBeUndefined()
  await visitor.getByRole('button', { name: /Speichern Elio/ }).click()
  const email = crypto.randomUUID() + '@example.test'
  await login(visitor, email)
  await expect(visitor).toHaveURL(/katzen\/.+saved=1$/)
  const other = await browser.newPage()
  await other.goto('/de/mein-bereich/favoriten')
  await advanceLoginWindow(email)
  await login(other, email)
  await expect(other.locator('article')).toContainText('Elio')
  const outsider = await browser.newPage()
  await outsider.goto('/de/anmelden')
  await login(outsider, crypto.randomUUID() + '@example.test')
  await expect(outsider).toHaveURL(/mein-bereich$/)
  await expect(outsider.locator('.saved-cards article')).toHaveCount(0)
  expect((await other.request.get(edit)).status()).toBe(403)
  await test.step('D3 D7 S1 S3 · sponsorship, reconciliation and protected publication', () =>
    journey(page, visitor, outsider, animal, email, photo, info))
  await test.step('S4 staff story and independent impact', () =>
    storyJourney(page, visitor, outsider, photo, capture))
  await test.step('D6 campaign review, checkout, closure and refunds', () =>
    campaignJourney(page, visitor, photo, capture))
  const addCard = async (slot: number, name: string) => {
    await openTask(page, '/de/admin/werkstatt/startseite')
    const work = page.locator('.taskcard')
    await work.locator('summary').filter({ hasText: 'Galerie' }).first().click()
    const picker = work.locator('[data-choice-name=gallery' + slot + ']')
    await picker.getByRole('button').first().click()
    await picker.getByRole('searchbox').fill(name)
    await picker.locator('button[aria-pressed]').filter({ hasText: name }).first().click()
    await work.getByText('Vorschau erstellen').click()
    await work.getByText('Startseite freigeben').click()
    await page.locator('dialog.decision button').last().click()
    await expect(work.getByText('Freigegebene Auswahl')).toBeVisible()
    await page.goto('/de')
  }
  await addCard(1, 'Elio')
  await expect(page.locator('.front')).toContainText('Elio')
  await expect(page.locator('.arrow')).toHaveCount(0)
  const edits = [edit]
  for (const [rank, name] of ['Milo', 'Nora'].entries()) {
    await page.goto('/de/admin/katzen/neu')
    await expandSections(page)
    await page.locator('[name=name]').fill(name)
    await page.getByRole('button', { name: 'Standort', exact: true }).click()
    await page.getByRole('button', { name: 'Athen', exact: true }).click()
    await page.locator('[name=story]').fill(name + ' liebt die Sonne.')
    await page.locator('[name=alt]').fill('Testbild ' + name)
    await expect(page.locator('[name=rights]')).toBeHidden()
    await page.locator('[name=available]').check()
    const portrait =
      process.env.KH_VISUAL === '1'
        ? await sharp('static/photos/' + (rank ? 'chania' : 'onkel') + '.webp')
            .jpeg()
            .toBuffer()
        : photo
    await upload.setInputFiles({ name: 'test.jpg', mimeType: 'image/jpeg', buffer: portrait })
    await page.locator('[name=rights]').check()
    await page.getByText('Entwurf speichern und prüfen').click()
    await review(page)
    edits.push((await current(page)).split('?')[0])
    await page.locator('.final button').click()
    await outcome(page)
    await expect(page).toHaveURL(/\/de\/katzen\/[a-f0-9-]+$/)
    await expect(page.locator('article h1')).toContainText(name)
    await addCard(rank + 2, name)
    await expect(page.locator('.post')).toHaveCount(rank + 2)
  }
  await test.step('V4 restore an earlier profile with fresh approval', () =>
    restoreJourney(page, visitor, edits[1], edits[2], capture))
  await page.goto('/de')
  await expect(page.locator('.stack .printLink')).toHaveCount(3)
  await capture('home')
  await page.goto('/de/katzen')
  await capture('stack')
  await page.goto('/de')
  await page.locator('.next').click()
  await expect(page.locator('.front')).toContainText('Milo')
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('.front')).toContainText('Nora')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const rect = await page.locator('.front .printLink').boundingBox()
  if (!rect) throw Error('Missing active print')
  await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2)
  await page.mouse.down()
  await page.mouse.move(rect.x + rect.width / 2 - 85, rect.y + rect.height / 2, { steps: 6 })
  await page.mouse.up()
  await expect(page.locator('.front')).toContainText('Elio')
  await page.locator('.front .printLink').click()
  await expect(page).toHaveURL(new RegExp(live + '$'))
  await page.goto('/de/katzen?q=Elio')
  await expect(page.locator('.grid article')).toHaveCount(1)
  await test.step('W5 offline capture, interrupted multipart and idempotent recovery', () =>
    offlineJourney(page, visitor, animal, photo, info))
  await test.step('V1 V2 import and split drafts', () => importJourney(page, visitor, info))
  await test.step('G4 private stop, cancellation escalation, gift and personal outreach', () =>
    farewell(page, other, visitor, animal, capture))
  for (const path of edits.slice(1)) {
    await openTask(page, path)
    await expandSections(page)
    await page.locator('[name=listed]').evaluate((el) => {
      const label = el.closest('label')!
      label.lastChild!.textContent = 'Profil anzeigen'
      label.parentElement!.append(label)
    })
    await page.locator('[name=available]').check()
    await page.locator('[name=listed]').uncheck()
    await expect(page.locator('[name=available]')).not.toBeChecked()
    await expect(page.locator('[name=rights]')).toBeHidden()
    await page.getByText('Entwurf speichern und prüfen').click()
    await review(page)
    await page.locator('.final button').click()
    await expect(page.locator('.taskcard')).toHaveAttribute('data-path', /admin\/katzen$/)
  }
  await page.goto('/de/katzen')
  await expect(page.locator('.post')).toHaveCount(0)
  expect((await visitor.request.get(live)).status()).toBe(404)
  expect((await visitor.request.get(image!)).status()).toBe(404)
  expect((await visitor.request.get(extra)).status()).toBe(404)
  const signingId = Buffer.from((await signingKey()).credentialId, 'base64').toString('base64url')
  await test.step('W4 shared phone, saved link and revoked forms', () => sharedPhone(page, other))
  operator('revoke', signingId)
  await Promise.all([visitor.close(), other.close(), outsider.close()])
})

async function journey(
  editor: Page,
  first: Page,
  second: Page,
  animal: string,
  email: string,
  photo: Buffer,
  info: TestInfo,
) {
  const area = '/de/mein-bereich/'
  const timeline = area + 'katzen/' + animal
  async function sponsor(page: Page, method: string) {
    await page.goto('/de/patenschaft/' + animal)
    await page.getByLabel(method).check()
    if (page === first)
      for (const width of [1440, 390]) {
        await page.setViewportSize({ width, height: width === 1440 ? 960 : 844 })
        await page.evaluate(async () => {
          await document.fonts.ready
          await Promise.all(Array.from(document.images, (img) => img.decode()))
        })
        await page.screenshot({ path: info.outputPath('checkout' + width + '.png') })
      }
    await page.locator('[name=consent]').check()
    await page.getByText('Weiter →').click()
    await expect(page.getByText('Bestätigung ausstehend')).toBeVisible()
    expect((await page.request.get(timeline)).status()).toBe(404)
    return page.locator('code').innerText()
  }
  async function optOut(page: Page, category: string) {
    await page.goto(area + 'konto?notifications=1')
    await page.locator('[name=' + category + ']').uncheck()
    if (category === 'personal') await page.locator('[name=emailLanguage]').selectOption('en')
    await page.locator('form.paper button').click()
    await expect(page).toHaveURL(/saved=1/)
  }
  const id = await sponsor(first, 'PayPal')
  execFileSync('pnpm', ['provider', id, 'timeout'])
  await openTask(editor, '/de/admin/beitraege/' + id)
  for (const n of [1, 0]) {
    await editor.getByText('Status erneut abgleichen').click()
    await expect(editor.locator('.taskcard[aria-busy=false] [role=status]')).toContainText(
      n + ' neue Ereignisse verarbeitet',
    )
  }
  await first.reload()
  await expect(first.getByText('Zahlung bestätigt')).toBeVisible()
  const other = await sponsor(second, 'TWINT')
  execFileSync('pnpm', ['provider', other, 'paid'])
  await openTask(editor, '/de/admin/beitraege')
  await editor.getByText('Jetzt abgleichen').click()
  await expect(editor.locator('.taskcard[aria-busy=false] [role=status]')).toContainText(
    'Abgleich abgeschlossen',
  )
  await expect(editor.locator('.taskcard section')).toContainText('Gebucht')
  for (const width of [1440, 320, 768, 1024, 390]) {
    await editor.setViewportSize({ width, height: width === 1440 ? 960 : 844 })
    await editor.evaluate(() => document.fonts.ready)
    expect(await editor.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    if ([390, 1440].includes(width))
      await editor.screenshot({ path: info.outputPath('funds' + width + '.png') })
  }
  async function publish(story: string, personal: boolean) {
    if (!personal) {
      await editor.goto('/de/admin/entwuerfe/neu?animal=' + animal)
      await expandSections(editor)
      await editor.locator('[name=recipient]').selectOption({ label: 'Nur für ' + email })
      await editor.locator('[name=story]').fill('Zweiter Entwurf zum selben Tier')
      await expect(editor.locator('[name=rights]')).toBeHidden()
      await editor.getByText('Entwurf speichern und prüfen').click()
      await expect(editor.locator('.taskcard')).toHaveAttribute('data-path', /step=review/)
    }
    await editor.goto('/de/admin/entwuerfe/neu?animal=' + animal)
    await expandSections(editor)
    if (personal)
      await editor.locator('[name=recipient]').selectOption({ label: 'Nur für ' + email })
    await editor.locator('[name=story]').fill(story)
    await editor
      .locator('[name=photo]')
      .setInputFiles({ name: 'update.jpg', mimeType: 'image/jpeg', buffer: photo })
    await editor.locator('[name=alt]').fill('Elio am Fenster')
    await editor.locator('[name=rights]').check()
    await editor.getByText('Entwurf speichern und prüfen').click()
    if (!personal) {
      await expect(editor.getByRole('heading', { name: 'Prüfung', exact: true })).toBeVisible()
      const reviewUrl = await current(editor)
      await editor.goto('/de/admin?task=' + reviewUrl.split('?')[0].split('/').pop())
      const note = 'Schreib den Paten, was Elio heute im Garten erlebt hat.'
      const form = editor.locator('form[name=note]').first()
      const fields = await form.evaluate(
        (el: HTMLFormElement) => Object.fromEntries(new FormData(el)) as Record<string, string>,
      )
      const headers = {
        Origin: new URL(editor.url()).origin,
        Accept: 'application/json',
        'x-sveltekit-action': 'true',
      }
      const repeat = { headers, form: { ...fields, body: note } }
      expect((await first.request.post('/de/admin?/note', repeat)).status()).toBe(403)
      await form.locator('textarea').fill(note)
      await form.locator('textarea').press('Control+Enter')
      await expect(editor.getByText(note)).toBeVisible()
      expect((await editor.request.post('/de/admin?/note', repeat)).status()).toBe(200)
      await editor.reload()
      await expect(editor.getByText(note)).toHaveCount(1)
      const preview = editor.locator('article.draft')
      await expect(preview).toContainText(story)
      await preview.locator('img').evaluate((img: HTMLImageElement) => img.decode())
      for (const width of [1440, 320, 768, 1024, 390]) {
        await editor.setViewportSize({ width, height: width === 1440 ? 960 : 844 })
        await editor.evaluate(() => document.fonts.ready)
        expect(await editor.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
        if ([1440, 390].includes(width))
          await editor.screenshot({ path: info.outputPath('admin' + width + '.png') })
      }
      await expect(form).toBeInViewport()
      await form.locator('textarea').fill('Noch nicht gespeichert')
      const switchTo = async (label: string) => {
        await editor.locator('.tabs button').nth(1).click()
        await editor.locator('#assistant .line').filter({ hasText: label }).click()
      }
      await switchTo('Persönlich')
      await expect(preview).toContainText('Zweiter Entwurf zum selben Tier')
      await expect(editor.getByText(note)).not.toBeVisible()
      const otherNote = editor.locator('form[name=note]:visible textarea')
      await expect(otherNote).toHaveValue('')
      await otherNote.fill('Nur im zweiten Entwurf')
      await editor.getByRole('button', { name: 'Notiz speichern' }).click()
      await expect(editor.getByText('Nur im zweiten Entwurf')).toBeVisible()
      await editor.getByRole('button', { name: 'Text, Foto oder Video bearbeiten' }).click()
      const media = editor.getByRole('region', { name: 'Entwurf bearbeiten' })
      await media
        .locator('[name=camera]')
        .setInputFiles({ name: 'camera.jpg', mimeType: 'image/jpeg', buffer: photo })
      await media.getByText('Entwurf speichern', { exact: true }).click()
      await expect(media).toBeHidden()
      await preview.locator('img').evaluate((img: HTMLImageElement) => img.decode())
      await switchTo('Privates Update')
      await expect(form.locator('textarea')).toHaveValue('Noch nicht gespeichert')
      await expect(editor.getByText('Nur im zweiten Entwurf')).not.toBeVisible()
      await expect(editor.getByText(note)).toBeVisible()
      await form.locator('textarea').fill('')
      await editor.locator('.tabs button').nth(1).click()
      await openTask(editor, '/de/admin/entwuerfe')
      const task = editor.locator('section a').filter({ hasText: 'Fortsetzen' }).first()
      await expect(task).toContainText('Elio')
      await task.locator('img').evaluate((img: HTMLImageElement) => img.decode())
      for (const width of [1440, 390]) {
        await editor.setViewportSize({ width, height: width === 1440 ? 960 : 844 })
        await editor.evaluate(() => document.fonts.ready)
        expect(await editor.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
        await editor.screenshot({ path: info.outputPath('tasks' + width + '.png') })
      }
      await editor.locator('.taskcard section a').filter({ hasText: 'Für Paten' }).first().click()
      await expect(editor.getByText(note)).toBeVisible()
      await editor.getByRole('button', { name: 'Text, Foto oder Video bearbeiten' }).click()
      const dialog = editor.getByRole('region', { name: 'Entwurf bearbeiten' })
      await dialog.locator('.form-section > summary').filter({ hasText: 'Nachricht' }).click()
      await dialog.getByText('KI-Hilfe für die Nachricht', { exact: false }).click()
      await dialog.getByLabel('Notizen für OpenAI').fill('Tierschutz')
      await dialog.getByText('Notizen an OpenAI senden').click()
      await expect(dialog.locator('blockquote del')).toHaveText(story)
      await expect(dialog.locator('blockquote ins')).toHaveText('Ein sicherer Platz für Katzen.')
      await dialog.getByText('Nachricht durch Vorschlag ersetzen').click()
      await expect(dialog.locator('[name=story]')).toHaveValue('Ein sicherer Platz für Katzen.')
      await expect(preview).toContainText(story)
      await dialog.locator('[name=story]').fill(story)
      await dialog.getByText('Entwurf speichern', { exact: true }).click()
      await expect(dialog).toBeHidden()
      await expect(editor.getByText('Entwurf gespeichert. Bitte erneut prüfen.')).toBeVisible()
      const stale = await editor.request.post('/de/admin?/note', repeat)
      expect((await stale.json()).status).toBe(409)
      await preview.getByRole('link', { name: 'Prüfen' }).click()
      await expect(editor.locator('.taskcard')).toHaveAttribute('data-path', reviewUrl)
    }
    await review(editor)
    const draft = (await current(editor)).split('?')[0]
    const post = draft.split('/').pop()!
    expect((await first.request.get('/api/updates/' + post)).status()).toBe(404)
    if (!personal) {
      await expect(editor.getByText('2 aktive Empfänger · 2 E-Mails')).toBeVisible()
      await optOut(second, 'shared')
      await editor.getByText('Empfänger prüfen').click()
      await editor.getByText('Update für Paten freigeben').click()
      await expect(editor.getByRole('alert')).toContainText('erneut prüfen')
      await editor.goto(draft + '?step=review')
      await review(editor)
    }
    await expect(editor.getByText('1 E-Mail nach')).toBeVisible()
    await editor.getByText('Empfänger prüfen').click()
    await editor.getByText('Update für Paten freigeben').click()
    await expect(editor.getByRole('heading', { name: 'Veröffentlicht' })).toBeVisible()
    return post
  }
  const video = await test.step('S1 private video and captions', () =>
    videoJourney(editor, first, second, animal, email, info, other, photo))
  const shared = await publish('Heute im Garten', false)
  const personal = await publish('Ein persönlicher Gruss', true)
  for (const page of [first, second]) {
    await page.goto(timeline)
    await expect(page.getByText('Heute im Garten')).toBeVisible()
    await expect(page.getByText('Schreib den Paten', { exact: false })).toHaveCount(0)
    await expect(page.getByText('Ein persönlicher Gruss')).toHaveCount(page === first ? 1 : 0)
    const res = await page.request.get('/api/updates/' + shared + '?w=480', {
      headers: { Range: 'bytes=0-9' },
    })
    expect(res.status()).toBe(206)
    expect((await res.body()).length).toBe(10)
    expect(res.headers()['cache-control']).toContain('no-store')
  }
  const mediaDb = postgres(process.env.DATABASE_URL!)
  try {
    const [paid] =
      await mediaDb`select starts::text,ends::text from coverage where contract=${other}`
    await mediaDb`update coverage set starts=now()-interval '31 days',ends=now()-interval '1 day' where contract=${other}`
    for (const query of ['', '?w=480']) {
      const url = '/api/updates/' + shared + query
      expect((await second.request.get(url, { headers: { Range: 'bytes=0-9' } })).status()).toBe(
        404,
      )
      expect((await first.request.get(url)).status()).toBe(200)
    }
    await mediaDb`update coverage set starts=${paid.starts},ends=${paid.ends} where contract=${other}`
  } finally {
    await mediaDb.end()
  }
  await first.getByText('Neue Nachricht senden').click()
  const text = 'Hat Elio einen Lieblingsplatz zum Schlafen?'
  await first.locator('[name=message]').fill(text)
  await first.getByText('Privat senden →').click()
  await expect(first.getByText(text)).toBeVisible()
  await first.locator('.follow').first().click()
  await first.waitForURL('**/fragen/*/*')
  const thread = first.url()
  await inspectLayout(first, 'thread')
  const denied = await second.request.get(thread)
  expect(denied.status()).toBe(404)
  expect(await denied.text()).not.toContain(text)
  expect(
    (
      await second.request.post(thread, {
        form: { key: crypto.randomUUID(), message: 'Fremde Nachricht' },
        headers: { Origin: new URL(thread).origin, Accept: 'text/html' },
      })
    ).status(),
  ).toBe(404)
  expect(await (await second.request.get(area + 'fragen')).text()).not.toContain(
    thread.split('/').pop()!,
  )
  await test.step('S2 private reply, stale approval and closure', () =>
    reply(editor, first, second, thread, email, info))
  const direct = area + 'nachrichten/' + personal
  await first.goto(direct)
  await inspectLayout(first, 'private-message')
  await expect(first.getByText('Ein persönlicher Gruss')).toBeVisible()
  expect((await second.request.get(direct)).status()).toBe(404)
  for (const query of ['', '?preview=1', '?w=480']) {
    expect((await second.request.get('/api/updates/' + personal + query)).status()).toBe(404)
  }
  for (const [name, path] of [
    ['questions', thread],
    ['note', direct],
    ['timeline', timeline],
    ['dashboard', area.slice(0, -1)],
    ['alerts', area + 'konto?notifications=1'],
    ['plans', area + 'patenschaften'],
    ['billing', area + 'zahlungen'],
  ]) {
    await first.goto(path)
    await expect(first.locator('main h1')).toBeVisible()
    if (name === 'plans')
      await expect(first.locator('.animals a[href="' + timeline + '"]')).toBeVisible()
    if (name === 'dashboard') await expect(first.locator('#updates')).toHaveCount(0)
    for (const width of [1440, 320, 768, 1024, 390]) {
      await first.setViewportSize({ width, height: width === 1440 ? 960 : 844 })
      await first.evaluate(() => document.fonts.ready)
      expect(
        await first.evaluate(() => document.documentElement.scrollWidth),
        name + ' width ' + width,
      ).toBe(width)
      if ([390, 1440].includes(width))
        await first.screenshot({ path: info.outputPath(name + width + '.png') })
    }
  }
  await second.goto(area + 'katzen/' + animal + '?compose=1#updates')
  await second.locator('[name=message]').fill('Was spielt Elio gerne?')
  await second.getByText('Privat senden →').click()
  await expect(second.getByText('Was spielt Elio gerne?')).toBeVisible()
  await second.locator('.note button.plain').first().click()
  const originalMessage = await second.locator('input[name=edit]').inputValue()
  const muted = (await second.locator('.follow').first().getAttribute('href'))!.split('/').pop()!
  await openTask(editor, '/de/admin/posteingang/' + muted)
  for (let n = 1; n <= 2; n++) {
    await editor.locator('textarea').fill('Antwort ' + n)
    await editor.getByText('Antwort prüfen').click()
    const send = editor.locator('form[action="?/send"]')
    await send.locator('[name=confirm]').check()
    await send.locator('button').click()
    await expect(editor.locator('#assistant .answer:visible')).toHaveCount(n)
    if (n === 1) await optOut(second, 'answers')
  }
  await expect(editor.getByText(/Kein Versand/)).toHaveCount(2)
  await second.goto(timeline + '?thread=' + muted)
  await expect(second.locator('.note button.plain')).toHaveCount(0)
  await expect(second.locator('.note.reply')).toHaveCount(2)
  const lateEdit = await second.request.post(timeline, {
    headers: { Origin: new URL(second.url()).origin, Accept: 'application/json' },
    form: {
      edit: originalMessage,
      original: 'Was spielt Elio gerne?',
      message: 'Nachträgliche Änderung',
    },
  })
  expect(await lateEdit.json()).toMatchObject({ type: 'failure', status: 409 })
  await second.goto(area + 'fragen/' + animal + '/' + muted)
  await expect(second.locator('.answer')).toHaveCount(2)
  await optOut(first, 'personal')
  await first.goto('/de/anmelden')
  await first.locator('[name=logout]').click()
  await expect(first).toHaveURL(/\/de$/)
  for (const part of ['video', 'poster', 'captions'])
    expect(
      (
        await first.request.get('/api/updates/' + video + '?part=' + part, {
          headers: { Range: 'bytes=0-9' },
        })
      ).status(),
    ).toBe(404)
  for (const post of [personal, shared]) {
    expect(
      (
        await first.request.get('/api/updates/' + post, { headers: { Range: 'bytes=0-9' } })
      ).status(),
    ).toBe(404)
  }
  const log = '/de/admin/verlauf?revision='
  expect((await second.request.get(log + shared)).status()).toBe(403)
  await editor.goto(log + shared)
  await expect(editor.locator('ol li')).toHaveText([/E-Mail für den Versand vorbereitet/])
  await expect(editor.locator('.surface form')).toHaveCount(0)
  execFileSync('pnpm', ['worker', '--drain'], {
    env: { ...process.env, ORIGIN: new URL(thread).origin },
  })
  await editor.reload()
  await expect(editor.locator('ol li')).toHaveText([
    /E-Mail für den Versand vorbereitet/,
    /Wird gesendet/,
    /An Mailserver übergeben/,
  ])
  await editor.goto(log + personal)
  await expect(editor.locator('ol li')).toHaveText([
    /E-Mail für den Versand vorbereitet/,
    /Kein Versand/,
  ])
  await editor.goto('/de/admin/verlauf?entity=' + muted)
  await expect(editor.locator('.record')).toHaveCount(2)
  await editor.locator('.record').first().getByText('Ansehen →').click()
  await expect(editor.locator('main')).toContainText('Kein Versand')
  expect(await editor.content()).not.toContain('Was spielt Elio gerne?')
  await editor.getByText('Zum privaten Gespräch →').click()
  await expect(editor).toHaveURL(new RegExp(muted + '$'))
  const sql = postgres(process.env.DATABASE_URL!)
  try {
    const replies =
      await sql`select m.question,n.state from notices n join question_messages m on m.id=n.target where n.purpose='answer' and m.question in (${muted},${thread.split('/').pop()!})`
    expect(replies).toHaveLength(3)
    expect(replies.filter((r) => r.question === muted)).toHaveLength(2)
    for (const row of replies)
      expect(row.state).toBe(row.question === muted ? 'suppressed' : 'accepted')
    const rows =
      await sql`select target,state from notices where target in (${shared},${personal},${id},${other})`
    expect(rows).toHaveLength(4)
    for (const row of rows)
      expect(row.state).toBe(row.target === personal ? 'suppressed' : 'accepted')
  } finally {
    await sql.end()
  }
  const api = 'http://127.0.0.1:58025/api/v1/'
  const result = await (
    await fetch(api + 'search?query=' + encodeURIComponent('to:' + email))
  ).json()
  const replies = result.messages.filter(
    (m: { Subject: string }) => m.Subject === 'New reply in your account',
  )
  expect(replies).toHaveLength(2)
  const links: string[] = []
  for (const reply of replies) {
    const mail = await (await fetch(api + 'message/' + reply.ID)).json()
    const url = mail.Text.match(/https?:\/\/\S+/)[0]
    expect(mail.Text.trim().replaceAll('\r', '')).toBe(
      'KatzenHerz · New reply in your account\n' + url,
    )
    expect((await second.request.get(url)).status()).toBe(404)
    links.push(url)
  }
  expect(new Set(links).size).toBe(2)
  const [link, otherLink] = links
  await first.goto(link)
  await expect(first).toHaveURL(/\/en\/anmelden\?answer=/)
  await advanceLoginWindow(email)
  await login(first, email)
  await expect(first).toHaveURL(/#message-/)
  await expect(first.locator('.answer:target')).toBeVisible()
  const targets = [first.url()]
  await first.goto(otherLink)
  await expect(first.locator('.answer:target')).toBeVisible()
  targets.push(first.url())
  expect(targets.filter((url) => url.includes('/fragen/kontakt/'))).toHaveLength(1)
  expect(targets.some((url) => url.includes(new URL(thread).pathname.slice(3)))).toBe(true)
  await first.goto('/de/anmelden')
  await first.locator('[name=logout]').click()
  await expect(first).toHaveURL(/\/de$/)
}

async function farewell(
  editor: Page,
  sponsor: Page,
  visitor: Page,
  animal: string,
  capture: (name: string) => Promise<void>,
) {
  editor.setDefaultTimeout(10000)
  const path = '/de/admin/gedenken/' + animal
  const memorial = '/de/erinnerung/' + animal
  const headers = { Origin: new URL(editor.url()).origin, Accept: 'text/html' }
  await sponsor.goto('/de/schenken')
  await expandSections(sponsor)
  await sponsor.locator('.gift-cat .selected').click()
  await sponsor.locator('[data-animal="' + animal + '"]').click()
  await sponsor.locator('[name=sender]').fill('Test')
  await sponsor.locator('[name=recipient]').fill('Lea')
  await sponsor.locator('[value=scheduled]').check()
  await sponsor.locator('[name=address]').fill(crypto.randomUUID() + '@example.test')
  await sponsor.locator('[name=consent]').check()
  await sponsor.getByText('Weiter →').click()
  const gift = await sponsor.locator('code').innerText()
  execFileSync('pnpm', ['provider', gift, 'paid'])
  const db = postgres(process.env.DATABASE_URL!)
  try {
    const [order] =
      await db`select m.contract from mandates m join payment_orders o on o.id=m.contract where o.animal=${animal} and o.method='TWINT'`
    await queueReminder(db, order.contract)
    const detail = '/de/admin/beitraege/' + order.contract
    expect((await sponsor.request.get(detail)).status()).toBe(403)
    await openTask(editor, detail)
    await expect(
      editor.locator('.taskcard').getByText('E-Mail für den Versand vorbereitet'),
    ).toBeVisible()
    await inspectLayout(editor, 'admin-case')
    await capture('renewalCase')
  } finally {
    await db.end()
  }
  expect((await sponsor.request.get(path)).status()).toBe(403)
  await editor.goto('/de/admin/katzen')
  await editor.locator('a[href="' + path + '"]').click()
  await capture('farewell')
  await openTask(editor, path)
  await editor.getByText('Todesfall prüfen').click()
  const date = editor.locator('[name=died]')
  await date.fill((await date.getAttribute('max'))!)
  const place = editor.locator('[name=location]')
  await place.fill('Falscher Standort')
  await editor.locator('[name=identity]').fill(animal.slice(-8))
  await editor.locator('[name=confirm]').check()
  await editor.getByText('Todesfall verbindlich erfassen').click()
  await expect(editor.getByRole('alert')).toContainText('Standort stimmt nicht')
  expect((await visitor.request.get('/de/katzen/' + animal)).status()).toBe(200)
  await date.fill((await date.getAttribute('max'))!)
  await place.fill((await place.getAttribute('placeholder'))!)
  await editor.locator('[name=identity]').fill('00000000')
  await editor.locator('[name=confirm]').check()
  await editor.getByText('Todesfall verbindlich erfassen').click()
  await expect(editor.getByRole('alert')).toContainText('Kennung')
  await expect(editor.locator('.receipt').filter({ hasText: 'Todesfall erfasst' })).toHaveCount(0)
  expect((await visitor.request.get('/de/katzen/' + animal)).status()).toBe(200)
  await date.fill((await date.getAttribute('max'))!)
  await place.fill((await place.getAttribute('placeholder'))!)
  await editor.locator('[name=identity]').fill(animal.slice(-8))
  await editor.locator('[name=confirm]').check()
  await editor.getByText('Todesfall verbindlich erfassen').click()
  await expect(editor.locator('.receipt').last()).toContainText('Todesfall erfasst')
  await expect(editor.locator('.taskcard[aria-busy=false] [role=status]')).toContainText(
    'Freigabe gesperrt',
  )
  expect((await visitor.request.get(memorial)).status()).toBe(404)
  expect((await visitor.request.get('/de/katzen/' + animal)).status()).toBe(404)
  expect((await sponsor.request.get('/de/patenschaft/' + animal)).status()).toBe(404)
  await expect(
    editor.locator('.taskcard').getByText('Bestätigung ausstehend', { exact: false }),
  ).toHaveCount(2)
  const buyerPage = await sponsor.request.get('/de/mein-bereich/patenschaften')
  expect(buyerPage.status()).toBe(200)
  expect(await buyerPage.text()).not.toMatch(/memorial|Einladung ersetzen|Todesfall/)
  const draft = path + '/seite'
  expect((await editor.request.get(draft)).status()).toBe(409)
  expect(
    (
      await editor.request.post(draft + '?/save', { headers, form: { version: '', story: 'Test' } })
    ).status(),
  ).toBe(409)
  const drain = (outage = '') =>
    execFileSync('pnpm', ['worker', '--drain'], {
      env: { ...process.env, KH_LOCAL_OUTAGE: outage },
    })
  drain('TWINT')
  await editor.goto('/de/admin')
  await expect(editor.locator('main')).toContainText('Kündigung prüfen')
  await editor.locator('a[href="' + path + '"]').click()
  await expect(editor.getByRole('alert')).toContainText('TWINT')
  await openTask(editor, path)
  await expect(editor.locator('.taskcard').getByText('Kündigung bestätigt')).toHaveCount(1)
  await capture('outage')
  await openTask(editor, '/de/admin/beitraege')
  await editor
    .locator('.taskcard')
    .getByRole('link', { name: /Kündigung · TWINT/ })
    .click()
  await expect(editor.getByText('Kein Versand')).toBeVisible()
  await editor.getByText('Erneut anfordern').click()
  await expect(editor.locator('.taskcard[aria-busy=false] [role=status]')).toContainText(
    'Erneut eingeplant',
  )
  await openTask(editor, path)
  await expect(editor.getByRole('alert')).toHaveCount(0)
  drain()
  await editor.reload()
  await expect(editor.locator('.taskcard').getByText('Kündigung bestätigt')).toHaveCount(2)
  const tasks = editor.locator('form[action="?/complete"]')
  await expect(tasks).toHaveCount(5)
  const task = await tasks.first().locator('[name=task]').inputValue()
  for (let n = 5; n > 0; n--) {
    const form = tasks.first()
    await form.locator('[name=resolution]').fill('Synthetische Klärung ' + n)
    await form.locator('[name=confirm]').check()
    await form.locator('button').click()
    await expect(tasks).toHaveCount(n - 1)
  }
  await expect(editor.locator('.taskcard[aria-busy=false] [role=status]')).toContainText(
    'Alle Aufgaben abgeschlossen',
  )
  expect(
    (
      await editor.request.post(path + '?/complete', {
        headers,
        form: { task, confirm: 'done', resolution: 'Doppelt' },
      })
    ).status(),
  ).toBe(409)
  expect((await visitor.request.get(memorial)).status()).toBe(404)
  await sponsor.goto('/de/mein-bereich/katzen/' + animal)
  await expect(sponsor.getByText('Heute im Garten')).toBeVisible()
  await sponsor.goto('/de/mein-bereich/zahlungen')
  const order = await sponsor.locator('section a[href*="/beitrag/"]').first().getAttribute('href')
  const recovery = await sponsor.request.get(
    '/de/mein-bereich/zahlungen/' + order!.split('/').pop(),
  )
  expect(recovery.status()).toBe(200)
  expect(await recovery.text()).not.toMatch(/memorial|Todesfall/)
  await sponsor.goto('/de/mein-bereich/katzen/' + animal)
  await editor.locator('.taskcard').getByText('Gedenkseite vorbereiten').click()
  const image = '/api/gedenken/' + animal
  expect((await visitor.request.get(image + '?preview=1')).status()).toBe(404)
  expect((await sponsor.request.get(draft)).status()).toBe(403)
  await expandSections(editor)
  await editor
    .locator('[name=story]')
    .fill('Sein Lieblingsplatz am Fenster bleibt uns in Erinnerung.')
  await expect(editor.locator('[name=rights]')).toBeHidden()
  await editor.locator('[name=photo]').check()
  await editor.locator('[name=rights]').check()
  await editor.locator('.taskcard .versions summary').filter({ hasText: 'English' }).click()
  await editor.locator('[name=en-story]').fill('We remember his sunny window seat.')
  await editor.locator('[name=en-alt]').fill('Elio by the window')
  await editor.getByText('Entwurf speichern und prüfen').click()
  await review(editor)
  await editor.locator('.languages').getByText('en', { exact: true }).click()
  await expect(editor.locator('.tribute')).toContainText('sunny window')
  expect((await visitor.request.get(image)).status()).toBe(404)
  expect((await visitor.request.get(memorial)).status()).toBe(404)
  const version = await editor.locator('[name=version]').inputValue()
  const publish = (approval: string) =>
    editor.request.post(draft + '?/publish', {
      headers,
      form: { version, approval, confirm: 'publish' },
      maxRedirects: 0,
    })
  const stale = await editor.locator('[name=approval]').inputValue()
  execFileSync('pnpm', ['provider', gift, 'dispute'])
  expect((await publish(stale)).status()).toBe(409)
  await openTask(editor, path)
  await expect(tasks).toHaveCount(1)
  await tasks.locator('[name=resolution]').fill('Testfall geprüft und geklärt')
  await tasks.locator('[name=confirm]').check()
  await tasks.locator('button').click()
  await expect(tasks).toHaveCount(0)
  expect((await publish(stale)).status()).toBe(409)
  await editor.goto(draft + '?step=review')
  await inspectLayout(editor, 'admin-memorial')
  await review(editor)
  const approval = await editor.locator('[name=approval]').inputValue()
  await editor.locator('.final button').click()
  await expect(editor).toHaveURL(new RegExp(memorial + '$'))
  await inspectLayout(editor, 'memorial')
  await capture('memorial')
  expect((await publish(approval)).status()).toBe(303)
  await visitor.goto('/de/aktuelles')
  await visitor.locator('a[href="' + memorial + '"]').click()
  await expect(visitor.getByText(/Sein Lieblingsplatz/)).toBeVisible()
  expect((await visitor.request.get(image)).status()).toBe(200)
  expect((await visitor.request.get(image + '?preview=1')).status()).toBe(404)
  expect(await visitor.content()).not.toMatch(
    /Synthetische Klärung|Heute im Garten|persönlicher Gruss|@example.test|patenschaft\//,
  )
  await visitor.goto('/el/erinnerung/' + animal)
  await expect(visitor.locator('.tribute p[lang=de]')).toBeVisible()
  await visitor.goto('/en/erinnerung/' + animal)
  await expect(visitor.locator('.tribute img')).toHaveAttribute('alt', 'Elio by the window')
  expect((await sponsor.request.get('/de/patenschaft/' + animal)).status()).toBe(404)
  await sponsor.reload()
  await expect(sponsor.getByText('Heute im Garten')).toBeVisible()
  const sql = postgres(process.env.DATABASE_URL!)
  try {
    expect(
      await sql`select from audit where target=${version} and action='memorial-publish'`,
    ).toHaveLength(1)
    expect(await sql`select from notices where target=${version} or target=${animal}`).toHaveLength(
      0,
    )
    expect(
      await sql`select from gifts where contract=${gift} and delivery='suppressed'`,
    ).toHaveLength(1)
    expect(
      await sql`select from audit where target=${animal} and action='private-stop'`,
    ).toHaveLength(1)
  } finally {
    await sql.end()
  }
}

async function reply(
  editor: Page,
  first: Page,
  second: Page,
  thread: string,
  email: string,
  info: TestInfo,
) {
  const id = thread.split('/').pop()!
  const inbox = '/de/admin/posteingang',
    detail = inbox + '/' + id
  const headers = { Origin: new URL(thread).origin, Accept: 'text/html' }
  expect((await first.request.get(inbox)).status()).toBe(403)
  expect((await second.request.get(detail)).status()).toBe(403)
  await editor.goto('/de/admin')
  await openTask(editor, '/de/admin/posteingang')
  await editor.locator('.taskcard a[href="' + detail + '"]').click()
  await expect(
    editor.getByRole('paragraph').filter({ hasText: /Hat Elio einen Lieblingsplatz/ }),
  ).toBeVisible()
  for (const width of [1440, 320, 768, 1024, 390]) {
    await editor.setViewportSize({ width, height: width === 1440 ? 960 : 844 })
    await editor.evaluate(() => document.fonts.ready)
    expect(await editor.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    if ([390, 1440].includes(width))
      await editor.screenshot({ path: info.outputPath('inbox' + width + '.png') })
  }
  const answer = 'Er schläft am liebsten im Korb am Fenster.'
  await editor.locator('textarea').fill(answer)
  await editor.getByText('Antwort prüfen').click()
  await expect(editor.getByText('Nur an ' + email)).toBeVisible()
  expect(await (await first.request.get(thread)).text()).not.toContain(answer)
  const send = editor.locator('form[action="?/send"]')
  const stale = {
    version: await send.locator('[name=version]').inputValue(),
    approval: await send.locator('[name=approval]').inputValue(),
    confirm: 'send',
  }
  await first.locator('textarea').fill('Oder im Garten?')
  await first.getByText('Privat senden →').click()
  await expect(first.getByText('Oder im Garten?')).toBeVisible()
  expect((await editor.request.post(detail + '?/send', { headers, form: stale })).status()).toBe(
    409,
  )
  await openTask(editor, detail)
  await expect(editor.locator('textarea')).toHaveValue(answer)
  await editor.getByText('Antwort prüfen').click()
  const approved = {
    version: await send.locator('[name=version]').inputValue(),
    approval: await send.locator('[name=approval]').inputValue(),
    confirm: 'send',
  }
  expect((await first.request.post(detail + '?/send', { headers, form: approved })).status()).toBe(
    403,
  )
  await send.locator('[name=confirm]').check()
  await send.locator('button').click()
  await expect(editor.locator('#assistant .answer:visible')).toContainText(answer)
  expect(
    (
      await editor.request.post(detail + '?/send', { headers, form: approved, maxRedirects: 0 })
    ).status(),
  ).toBe(303)
  await first.reload()
  await expect(first.getByText(answer)).toHaveCount(1)
  expect((await second.request.get(thread)).status()).toBe(404)
  await editor.getByText('Frage abschließen').click()
  await editor.locator('dialog.decision').getByText('Frage abschließen').click()
  await expect(editor.locator('.taskcard[aria-busy=false] [role=status]')).toContainText(
    'Abgeschlossen',
  )
  await first.reload()
  await expect(first.getByRole('status')).toContainText('Abgeschlossen')
  await expect(first.locator('textarea')).toHaveCount(0)
  expect(
    (
      await first.request.post(thread, {
        headers,
        form: { message: 'Noch eine Frage', key: crypto.randomUUID() },
      })
    ).status(),
  ).toBe(409)
  await first.goto('/de/kontakt')
  await first.locator('[name=name]').fill('Karin')
  await first.locator('[name=message]').fill('Darf ich beim Flohmarkt helfen?')
  await first.locator('[value=preview]').click()
  await first.locator('[value=send]').click()
  await first.locator('main a[href*="/fragen/kontakt/"]').click()
  await expect(first.getByText('Darf ich beim Flohmarkt helfen?')).toBeVisible()
  await openTask(editor, inbox + '/' + first.url().split('/').pop())
  await editor.locator('textarea').fill('Sehr gerne, wir freuen uns auf dich!')
  await editor.getByText('Antwort prüfen').click()
  await send.locator('[name=confirm]').check()
  await send.locator('button').click()
  await expect(editor.locator('#assistant .answer:visible')).toContainText('Sehr gerne')
  await first.reload()
  await expect(first.locator('.answer')).toContainText('Sehr gerne')
  expect((await second.request.get(first.url())).status()).toBe(404)
}

async function videoJourney(
  editor: Page,
  first: Page,
  second: Page,
  animal: string,
  email: string,
  info: TestInfo,
  other: string,
  photo: Buffer,
) {
  const buffer = execFileSync('ffmpeg', [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    'testsrc2=s=320x180:d=2',
    '-metadata',
    'title=Private source',
    '-c:v',
    'libx264',
    '-movflags',
    'frag_keyframe+empty_moov',
    '-f',
    'mp4',
    'pipe:1',
  ])
  const timeline = '/de/mein-bereich/katzen/' + animal
  const viewer = '/de/mein-bereich/medien/'
  let last = ''
  await openTask(editor, '/de/admin/entwuerfe')
  await expect(editor.locator('.taskcard')).toContainText('Paten-Entwürfe')
  await expect(editor.locator('.taskcard a[href*="neu?animal"]')).toHaveCount(0)
  await editor.goto('/de/admin/entwuerfe/neu?animal=' + animal)
  for (const personal of [false, true]) {
    if (personal) await editor.goto('/de/admin/entwuerfe/neu?animal=' + animal)
    await expandSections(editor)
    const field = editor.locator('[name=story]')
    await field.fill('Entwurf')
    await editor.setViewportSize({ width: 320, height: 350 })
    await expect(editor.locator('header nav')).toBeHidden()
    await expect(field).toBeInViewport()
    await editor.setViewportSize({ width: 390, height: 844 })
    await expect(field).toHaveValue('Entwurf')
    if (!personal) {
      const camera = editor.locator('[name=camera]')
      await expect(camera).toHaveAttribute('capture', 'environment')
      await camera.setInputFiles({ name: 'camera.jpg', mimeType: 'image/jpeg', buffer: photo })
      await expect(editor.locator('fieldset img')).toBeVisible()
      await editor.locator('[name=de-videoAlt]').fill('Farbmuster im Video')
      await editor.locator('.taskcard .versions summary').filter({ hasText: 'English' }).click()
      await editor.locator('[name=en-story]').fill('Shared video')
      await editor.locator('[name=en-alt]').fill('Test photo')
      await editor.locator('[name=en-videoAlt]').fill('Moving colours')
      await editor.locator('.taskcard .versions summary').filter({ hasText: 'English' }).click()
    }
    if (personal)
      await editor.locator('[name=recipient]').selectOption({ label: 'Nur für ' + email })
    await editor.locator('[name=story]').fill(personal ? 'Dein Video' : 'Gemeinsames Video')
    await editor.locator('[name=alt]').fill('Farbmuster')
    await editor.locator('[name=transcript]').fill('00:00 Farben\n00:01 Bewegung')
    async function upload(data: Buffer) {
      await editor
        .locator('[name=video]')
        .setInputFiles({ name: 'clip.mp4', mimeType: 'video/mp4', buffer: data })
      await editor.locator('[name=rights]').check()
      await editor.getByText('Entwurf speichern und prüfen').click()
      await expect(editor.getByText('Zur Vorschau', { exact: true })).toBeDisabled()
      execFileSync('pnpm', ['worker', '--drain'])
      await openTask(editor, await current(editor))
    }
    if (!personal) {
      await upload(Buffer.from('invalid'))
      await expect(editor.getByText(/konnte nicht verarbeitet/)).toBeVisible()
      await editor.getByText('Bearbeiten', { exact: true }).click()
    }
    await expandSections(editor)
    await upload(buffer)
    await expect(editor.getByText('Zur Vorschau', { exact: true })).toBeEnabled()
    const post = (await current(editor)).split('?')[0].split('/').pop()!
    last = post
    const base = '/api/updates/' + post + '?part='
    expect((await first.request.get(base + 'video')).status()).toBe(404)
    await review(editor)
    await expect(editor.locator('.taskcard video')).toBeVisible()
    if (!personal) {
      await editor.locator('.language').filter({ hasText: /^en$/ }).click()
      await expect(editor.locator('.taskcard video')).toHaveAccessibleName('Moving colours')
      await expect(editor.locator('.taskcard figure img')).toHaveAttribute('alt', 'Test photo')
      await expect(editor.locator('main')).toContainText('1 Foto und 1 Video')
      await editor.locator('.language').filter({ hasText: /^el$/ }).click()
      await expect(editor.locator('main')).toContainText('Στα γερμανικά')
      expect((await first.request.get('/api/updates/' + post)).status()).toBe(404)
    }
    await editor.getByText('Empfänger prüfen').click()
    const form = editor.locator('form[action="?/publish"]')
    const publish = Object.fromEntries(
      await form.evaluate((f) => Array.from(new FormData(f as HTMLFormElement).entries())),
    ) as Record<string, string>
    await editor.getByText('Update für Paten freigeben').click()
    await expect(editor.getByRole('heading', { name: 'Veröffentlicht' })).toBeVisible()
    const again = await editor.request.post('/de/admin/entwuerfe/' + post + '?/publish', {
      form: publish,
      headers: { Origin: new URL(editor.url()).origin, Accept: 'text/html' },
      maxRedirects: 0,
    })
    expect(again.status()).toBe(303)
    if (!personal) {
      expect((await first.request.get('/api/updates/' + post)).status()).toBe(200)
      const db = postgres(process.env.DATABASE_URL!)
      try {
        expect(
          await db`select id from audit where action='update-published' and target=${post}`,
        ).toHaveLength(1)
        expect(
          await db`select id from notices where purpose='update' and target=${post}`,
        ).toHaveLength(2)
      } finally {
        await db.end()
      }
    }
    for (const part of ['video', 'poster', 'captions']) {
      const response = await second.request.get(base + part, { headers: { Range: 'bytes=0-9' } })
      expect(response.status()).toBe(personal ? 404 : part === 'captions' ? 200 : 206)
      expect((await second.request.get(base + part + '&preview=1')).status()).toBe(404)
    }
    expect((await second.request.get(viewer + post)).status()).toBe(personal ? 404 : 200)
    if (!personal) {
      const sql = postgres(process.env.DATABASE_URL!)
      try {
        const [period] =
          await sql`select starts::text, ends::text from coverage where contract=${other}`
        await sql`update coverage set starts=now()-interval '31 days',ends=now()-interval '1 day' where contract=${other}`
        await sql`update mandates set failure=now()-interval '167 hours' where contract=${other}`
        expect(
          (await second.request.get(base + 'video', { headers: { Range: 'bytes=10-' } })).status(),
        ).toBe(206)
        await sql`update mandates set failure=now()-interval '168 hours' where contract=${other}`
        for (const part of ['poster', 'video', 'captions'])
          expect(
            (await second.request.get(base + part, { headers: { Range: 'bytes=10-' } })).status(),
          ).toBe(404)
        expect((await second.request.get(viewer + post)).status()).toBe(404)
        await sql`update mandates set failure=null where contract=${other}`
        await sql`update coverage set starts=${period.starts},ends=${period.ends} where contract=${other}`
      } finally {
        await sql.end()
      }
    }
    const full = await first.request.get(base + 'video')
    expect(full.headers()['cache-control']).toContain('no-store')
    expect(full.headers()['content-type']).toBe('video/webm')
    const bytes = await full.body()
    expect(bytes.includes('Private source')).toBe(false)
    for (const range of [
      'bytes=-10',
      'bytes=10-',
      'bytes=1-8',
      'bytes=-0',
      'bytes=',
      'bytes=4-1',
      'bytes=1-2,4-5',
    ]) {
      const res = await first.request.get(base + 'video', { headers: { Range: range } })
      const expected =
        range === 'bytes=-10'
          ? bytes.subarray(-10)
          : range === 'bytes=10-'
            ? bytes.subarray(10)
            : range === 'bytes=1-8'
              ? bytes.subarray(1, 9)
              : null
      expect(res.status()).toBe(expected ? 206 : 416)
      if (expected) expect((await res.body()).equals(expected)).toBe(true)
    }
    await first.goto(timeline)
    await first.locator('a.clip[href="' + viewer + post + '"]').click()
    const player = first.locator('video')
    await player.evaluate(async (v: HTMLVideoElement) => {
      v.muted = true
      await v.play()
      v.currentTime = 1.2
      v.pause()
    })
    await expect
      .poll(() => player.evaluate((v: HTMLVideoElement) => v.textTracks[0].cues?.length))
      .toBe(2)
    if (personal) {
      await inspectLayout(first, 'video')
      await first.route('**/api/updates/*?part=video', (r) => r.abort())
      await first.reload()
      await expect(first.getByRole('alert')).toContainText('nicht verfügbar')
      await expect(first.getByText(/00:01 Bewegung/)).toBeVisible()
      for (const width of [1440, 320, 768, 1024, 390]) {
        await first.setViewportSize({ width, height: width === 1440 ? 960 : 844 })
        await first.evaluate(() => document.fonts.ready)
        expect(await first.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
        if ([390, 1440].includes(width))
          await first.screenshot({ path: info.outputPath('video' + width + '.png') })
      }
      await first.unroute('**/api/updates/*?part=video')
      await first.getByText('Erneut versuchen').click()
      await expect
        .poll(() => player.evaluate((v: HTMLVideoElement) => v.readyState))
        .toBeGreaterThan(0)
    }
  }
  return last
}

async function storyJourney(
  editor: Page,
  visitor: Page,
  payer: Page,
  photo: Buffer,
  capture: (name: string) => Promise<void>,
) {
  await editor.goto('/de/admin')
  await openTask(editor, '/de/admin/inhalte')
  await editor.getByText('Neue Geschichte →').click()
  await expandSections(editor)
  await editor.locator('[name=campaign]').selectOption({ label: 'Warme Plätze für kalte Nächte' })
  const title = 'Ein Winter in Chania'
  const entry = await editor.locator('[name=entry]').inputValue()
  const path = '/de/admin/inhalte/' + entry
  const story = '/de/aktuelles/' + entry
  const headers = { Origin: new URL(editor.url()).origin, Accept: 'text/html' }
  expect((await payer.request.get(path)).status()).toBe(403)
  for (const [key, value] of Object.entries({
    title,
    story: 'Erster Entwurf',
    byline: 'Team Chania',
    location: 'Kreta',
    source: '',
    alt: 'Häuser im Hof',
    caption: 'In Chania',
  }))
    await editor.locator('[name=' + key + ']').fill(value)
  await editor
    .locator('[name=photo]')
    .setInputFiles({ name: 'story.jpg', mimeType: 'image/jpeg', buffer: photo })
  await editor.locator('.taskcard .versions summary').filter({ hasText: 'English' }).click()
  await editor.locator('[name=en-title]').fill('Winter in Chania')
  await editor.locator('[name=en-story]').fill('Our team visits the colony.')
  await editor.locator('[name=en-alt]').fill('Shelters in the yard')
  await editor.locator('[name=rights]').check()
  await capture('pages')
  await editor.getByText('Entwurf speichern und prüfen').click()
  await review(editor)
  const approval = async () => ({
    approval: await editor.locator('[name=approval]').inputValue(),
    version: await editor.locator('[name=version]').inputValue(),
    confirm: 'publish',
  })
  const stale = await approval()
  const send = (form: Record<string, string>) =>
    editor.request.post(path + '?/publish', { form, headers, maxRedirects: 0 })
  expect((await visitor.request.get(story)).status()).toBe(404)
  expect(await (await visitor.request.get('/de/aktuelles')).text()).not.toContain(title)
  expect(await (await visitor.request.get('/de/aktionen/winter')).text()).not.toContain(title)
  expect(await (await payer.request.get('/de/mein-bereich')).text()).not.toContain(title)
  for (const suffix of ['', '?preview=1'])
    expect((await visitor.request.get('/api/stories/' + stale.version + suffix)).status()).toBe(404)
  await editor.getByText('Bearbeiten', { exact: true }).click()
  await expandSections(editor)
  await editor.locator('[name=story]').fill('Unser Team besucht die Kolonie.')
  await expect(editor.locator('[name=rights]')).toBeHidden()
  await editor.getByText('Entwurf speichern und prüfen').click()
  await expect(editor.getByRole('heading', { name: 'Prüfung', exact: true })).toBeVisible()
  expect((await send(stale)).status()).toBe(409)
  await review(editor)
  const ready = await approval()
  await editor.locator('a.lang').filter({ hasText: /^en$/ }).click()
  await expect(editor.getByText('Winter in Chania', { exact: true })).toBeVisible()
  await editor.locator('.final button').click()
  await outcome(editor)
  await expect(editor).toHaveURL(new RegExp(story + '$'))
  await expect(editor.locator('main')).not.toContainText('Quelle ·')
  await capture('story')
  await editor.goto('/de/aktuelles')
  await capture('news')
  await editor.goto(story)
  expect((await send(ready)).status()).toBe(303)
  await visitor.goto('/el/aktuelles/' + entry)
  await inspectLayout(visitor, 'story')
  await expect(visitor.getByText('Στα γερμανικά')).toBeVisible()
  await expect(visitor.getByText('Unser Team besucht die Kolonie.')).toBeVisible()
  expect((await visitor.request.get('/api/stories/' + ready.version)).status()).toBe(200)
  expect((await visitor.request.get('/api/stories/' + ready.version + '?preview=1')).status()).toBe(
    404,
  )
  await payer.goto('/de/mein-bereich')
  await payer.locator('main a[href="/de/aktionen/winter"]').first().click()
  await expect(payer.getByText('Zum Bericht', { exact: true })).toHaveCount(0)
  await payer.goto(story)
  await editor.goto('/de/aktionen/winter')
  await capture('campaign')
  await expect(payer).toHaveURL(new RegExp(story + '$'))
  await openTask(editor, path)
  await expandSections(editor)
  await editor.locator('[name=story]').fill('Unveröffentlichte Änderung')
  await editor.locator('[name=source]').fill('Feldbericht')
  await expect(editor.locator('[name=rights]')).toBeHidden()
  await editor.getByText('Entwurf speichern und prüfen').click()
  await expect(editor.getByRole('heading', { name: 'Prüfung', exact: true })).toBeVisible()
  const reader = await editor.context().newPage()
  await reader.goto('/de/admin/inhalte')
  const row = reader.locator('.story-row').filter({ hasText: title })
  await expect(row).toContainText('Unveröffentlichte Änderung')
  await expect(row).toContainText('Team Chania')
  await row.click()
  const view = reader.locator('.reader')
  await expect(view.locator('.text')).toHaveText('Unveröffentlichte Änderung')
  await expect(view).toContainText('Feldbericht')
  await expect(view.locator('img')).toHaveAttribute('src', /preview=1/)
  await expect(view.locator('form')).toHaveCount(0)
  await view.getByRole('button', { name: 'Veröffentlicht' }).click()
  await expect(view.locator('.text')).toHaveText('Unser Team besucht die Kolonie.')
  await expect(view.locator('dt').filter({ hasText: 'Quelle' })).toHaveCount(0)
  await expect(view).toContainText('Warme Plätze für kalte Nächte')
  await expect(view.locator('figcaption')).toHaveText('In Chania')
  await inspectLayout(reader, 'admin-story')
  await expect
    .poll(() => view.locator('img').evaluate((i) => (i as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0)
  for (const width of [1440, 390, 320]) {
    await reader.setViewportSize({ width, height: width === 1440 ? 960 : 844 })
    await expect
      .poll(() => reader.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(width)
    if (process.env.KH_CAT_CAPTURE)
      await reader.screenshot({
        path: '.local/story' + width + '.png',
        fullPage: true,
        animations: 'disabled',
      })
  }
  await view.locator('select').selectOption('en')
  await expect(view.locator('.text')).toHaveText('Our team visits the colony.')
  await expect(view.locator('img')).toHaveAttribute('alt', 'Shelters in the yard')
  await view.locator('select').selectOption('el')
  await expect(view.getByRole('status')).toContainText('deutschen Text')
  await view.getByRole('button', { name: 'Mein Entwurf' }).click()
  await expect(view.locator('.text')).toHaveText('Unveröffentlichte Änderung')
  await expect(view).toContainText('Feldbericht')
  await reader.close()
  await visitor.goto(story)
  await expect(visitor.getByText('Unser Team besucht die Kolonie.')).toBeVisible()
  expect(await visitor.content()).not.toContain('Unveröffentlichte Änderung')
  await review(editor)
  const changed = await approval()
  await editor.locator('.final button').click()
  await outcome(editor)
  await expect(editor).toHaveURL(new RegExp(story + '$'))
  await openTask(editor, '/de/admin/verlauf?revision=' + ready.version)
  await editor.getByText('Als Entwurf öffnen →').click()
  await expect(editor.locator('.taskcard')).toHaveAttribute('data-path', new RegExp(path + '$'))
  await expandSections(editor)
  await expect(editor.locator('[name=story]')).toHaveValue('Unser Team besucht die Kolonie.')
  await visitor.reload()
  await expect(visitor.getByText('Unveröffentlichte Änderung')).toBeVisible()
  expect((await send(changed)).status()).toBe(409)
  await expect(editor.locator('[name=rights]')).toBeHidden()
  await editor.getByText('Entwurf speichern und prüfen').click()
  await review(editor)
  const restored = await approval()
  expect(restored.approval).not.toBe(ready.approval)
  await editor.locator('.final button').click()
  await outcome(editor)
  await expect(editor).toHaveURL(new RegExp(story + '$'))
  await visitor.reload()
  await expect(visitor.getByText('Unser Team besucht die Kolonie.')).toBeVisible()
  await editor.goto('/de/admin/verlauf?revision=' + restored.version)
  await editor.getByRole('button', { name: 'Wiederhergestellt aus anzeigen' }).click()
  await expect(editor.locator('[popover]:popover-open code')).toHaveText(ready.version)
  await editor.keyboard.press('Escape')
  await editor.getByRole('button', { name: 'Vorherige Version anzeigen' }).click()
  await expect(editor.locator('[popover]:popover-open code')).toHaveText(changed.version)
  await editor.keyboard.press('Escape')
}

async function campaignJourney(
  editor: Page,
  guest: Page,
  photo: Buffer,
  capture: (name: string) => Promise<void>,
) {
  editor.setDefaultTimeout(10000)
  await editor.goto('/de/admin')
  await openTask(editor, '/de/admin/aktionen')
  await editor.getByText('Neue Aktion →').click()
  const id = await editor.locator('[name=id]').inputValue()
  const path = '/de/admin/aktionen/' + id,
    live = '/de/aktionen/' + id
  const headers = { Origin: new URL(editor.url()).origin, Accept: 'text/html' }
  const post = (page: Page, url: string, form: Record<string, string>) =>
    page.request.post(url, { headers, form, maxRedirects: 0 })
  expect((await guest.request.get(path)).status()).toBe(403)
  expect((await post(guest, path + '?/save', {})).status()).toBe(403)
  const terms = {
    title: 'Schutz für Chania',
    purpose: 'Schlafhäuser für unsere Katzen',
    story: 'In Chania fehlt ein trockener Platz.\n\nHier entstehen die ersten Schlafhäuser.',
    day: '2032-03-28',
    target: '3000,25',
    source: 'Interne Testquelle',
    alt: 'Häuser',
    rights: 'yes',
  }
  await expandSections(editor)
  await expect(editor.locator('[name=rights]')).toBeHidden()
  const textOnly = crypto.randomUUID()
  const noPhoto = await post(editor, '/de/admin/aktionen/neu?/save', {
    id: textOnly,
    version: '',
    title: 'Nur Text',
    purpose: terms.purpose,
    day: terms.day,
    target: terms.target,
  })
  expect(noPhoto.status()).toBe(303)
  for (const invalid of [{ day: '2001-01-01' }, { target: '0' }, { purpose: '  ' }]) {
    expect(
      (
        await post(editor, '/de/admin/aktionen/neu?/save', {
          ...terms,
          id,
          version: '',
          ...invalid,
        })
      ).status(),
    ).toBe(422)
  }
  for (const [name, value] of Object.entries(terms))
    if (name !== 'rights') await editor.locator('[name=' + name + ']').fill(value)
  await editor
    .locator('[name=photo]')
    .setInputFiles({ name: 'test.jpg', mimeType: 'image/jpeg', buffer: photo })
  await editor.locator('.taskcard .versions summary').filter({ hasText: 'English' }).click()
  for (const [name, value] of Object.entries({
    title: 'Shelter for Chania',
    purpose: 'Shelters for cats',
    story: 'The cats need a dry place to sleep.',
    alt: 'Shelters',
  }))
    await editor.locator('[name=en-' + name + ']').fill(value)
  const save = async () => {
    if (
      await editor
        .locator('[name=photo]')
        .evaluate((input: HTMLInputElement) => input.files?.length)
    )
      await editor.locator('[name=rights]').check()
    else await expect(editor.locator('[name=rights]')).toBeHidden()
    await editor.getByText('Entwurf speichern und prüfen').click()
    await expect(editor.locator('.taskcard')).toHaveAttribute(
      'data-path',
      new RegExp(id + '[?]step=review'),
    )
  }
  const approve = async () => {
    const checks = editor.locator('form[action="?/review"] input[type=checkbox]')
    await expect(checks).toHaveCount(1)
    for (const box of await checks.all()) await box.check()
    await editor.getByText('Zur Vorschau').click()
    await expect(editor.locator('.final button')).toBeVisible()
    return {
      version: await editor.locator('[name=version]').inputValue(),
      approval: await editor.locator('[name=approval]').inputValue(),
      confirm: 'publish',
    }
  }
  await editor.locator('[name=source]').fill('')
  await save()
  await expect(editor.locator('.taskcard')).not.toContainText('Quelle für die Redaktion')
  expect((await guest.request.get(live)).status()).toBe(404)
  const old = await approve()
  await editor.getByText('Helfen · Aktionskarte').click()
  await expect(editor.locator('.taskcard details[open] .meter h2')).toContainText(terms.title)
  expect((await guest.request.get('/api/campaigns/' + old.version + '?preview=1')).status()).toBe(
    404,
  )
  await openTask(editor, path)
  await expandSections(editor)
  await editor.locator('[name=source]').fill(terms.source)
  await editor.locator('[name=title]').fill('Schlafhäuser in Chania')
  await editor.locator('[name=featured]').check()
  await capture('fundraiser')
  await save()
  expect((await post(editor, path + '?/publish', old)).status()).toBe(409)
  const ready = await approve()
  await editor.locator('a[href$="lang=en"]').click()
  await expect(editor.locator('.taskcard .split .meter p[lang=en]')).toHaveText('Shelters for cats')
  for (const placement of ['Helfen · Aktionskarte', 'Startseite · Hauptaktion']) {
    const preview = editor
      .locator('.taskcard details')
      .filter({ has: editor.getByText(placement, { exact: true }) })
    await preview.locator('summary').click()
    await expect(preview.getByText('Shelters for cats')).toBeVisible()
    await expect(preview.locator('a')).toHaveCount(0)
  }
  await editor.locator('.final button').click()
  await outcome(editor)
  await expect(editor).toHaveURL(new RegExp(live + '$'))
  expect((await post(editor, path + '?/publish', ready)).status()).toBe(303)
  await capture('campaignLive')
  await guest.goto('/de')
  await expect(guest.locator('.current .action')).toHaveAttribute('href', live)
  await expect(guest.locator('#menu a').nth(1)).toHaveAttribute('href', '/de/aktuelles')
  await guest.goto('/en/aktionen/' + id)
  await expect(guest.getByRole('heading', { name: 'Shelter for Chania' })).toBeVisible()
  await expect(guest.getByAltText('Shelters')).toBeVisible()
  await expect(guest.locator('.campaign-story')).toContainText(
    'The cats need a dry place to sleep.',
  )
  await expect(guest.locator('.campaign-intro')).not.toContainText('a dry place')
  expect(await guest.content()).not.toContain(terms.source)
  expect((await guest.request.get('/api/campaigns/' + ready.version)).status()).toBe(200)
  await guest.goto('/el/aktionen/' + id)
  await expect(guest.locator('.campaign-story p')).toHaveCount(2)
  await expect(guest.locator('.campaign-story')).toHaveAttribute('lang', 'de')
  await expect(guest.getByText('Στα γερμανικά')).toBeVisible()
  const donate = async (method: string) => {
    await guest.goto(live)
    await guest.locator('[name=receiptEmail]').fill('editor-guest@example.test')
    await guest.locator('[name=amount]').fill('12,50')
    await guest.getByLabel(method).check()
    await guest.getByText('Weiter →').click()
    await guest.locator('#donation button').click()
    return guest.locator('code').innerText()
  }
  const previous = await donate('TWINT')
  await openTask(editor, path)
  await expandSections(editor)
  await editor.locator('[name=target]').fill('3100,25')
  await editor.locator('[name=purpose]').fill('Schlafhäuser für Katzen in Chania')
  await save()
  expect(await (await guest.request.get(live)).text()).not.toContain(
    'Schlafhäuser für Katzen in Chania',
  )
  const reader = await editor.context().newPage()
  await reader.goto('/de/admin/aktionen')
  const row = reader.locator('.fund[href="' + path + '"]')
  await expect(row).toContainText('Änderungen im Entwurf')
  await expect(row.locator('progress')).toHaveAttribute('max', '300025')
  await row.click()
  const view = reader.locator('.fundraiser')
  await expect(view.locator('.purpose')).toHaveText(terms.purpose)
  await view.getByRole('button', { name: 'Mein Entwurf' }).click()
  await expect(view.locator('.purpose')).toHaveText('Schlafhäuser für Katzen in Chania')
  await expect(view.locator('img')).toHaveAttribute('src', /preview=1/)
  await expect(view.locator('progress')).toHaveAttribute('max', '300025')
  await expect(view.locator('.facts')).toContainText(terms.source)
  await view.locator('select').selectOption('en')
  await expect(view.locator('.purpose')).toHaveText('Shelters for cats')
  await inspectLayout(reader, 'admin-campaign')
  await view.locator('select').selectOption('el')
  await expect(view.getByRole('status')).toContainText('deutschen Text')
  const revised = await approve()
  await editor.locator('.final button').click()
  await outcome(editor)
  await expect(editor).toHaveURL(new RegExp(live + '$'))
  await expect(editor.getByText('Schlafhäuser für Katzen in Chania')).toBeVisible()
  expect(
    (
      await post(guest, live, {
        revision: ready.version,
        key: crypto.randomUUID(),
        amount: '12',
        receiptEmail: 'editor-guest@example.test',
        currency: 'CHF',
        method: 'TWINT',
      })
    ).status(),
  ).toBe(400)
  expect((await guest.request.get('/api/campaigns/' + ready.version)).status()).toBe(404)
  const paid = await donate('TWINT'),
    late = await donate('PayPal')
  const simulate = (...args: string[]) => execFileSync('pnpm', ['provider', ...args])
  simulate(previous, 'paid')
  simulate(paid, 'paid')
  simulate(paid, 'paid')
  await openTask(editor, path)
  await expect(editor.locator('.taskcard progress')).toHaveAttribute('value', '1250')
  await expect(editor.locator('.taskcard progress')).toHaveAttribute('max', '310025')
  await capture('fundraiserOpen')
  const history = '/de/admin/verlauf?revision=' + ready.version
  await openTask(editor, history)
  await editor.getByText('Als Entwurf öffnen →').click()
  await expect(editor.locator('.taskcard')).toHaveAttribute('data-path', new RegExp(path + '$'))
  await expect(editor.locator('[name=purpose]')).toHaveValue(terms.purpose)
  await expect(editor.locator('[name=target]')).toHaveValue('3100.25')
  await expect(editor.locator('.taskcard progress')).toHaveAttribute('value', '1250')
  expect(await (await guest.request.get(live)).text()).toContain(
    'Schlafhäuser für Katzen in Chania',
  )
  await editor.getByText('Aktion abschliessen').click()
  await editor.getByText('Abschluss bestätigen').click()
  await expect(editor.getByRole('heading', { name: /abgeschlossen/ })).toBeVisible()
  expect(
    (
      await post(guest, live, {
        revision: revised.version,
        key: crypto.randomUUID(),
        amount: '12',
        receiptEmail: 'editor-guest@example.test',
        currency: 'CHF',
        method: 'TWINT',
      })
    ).status(),
  ).toBe(400)
  await openTask(editor, history)
  await expect(editor.locator('.taskcard').getByText('Nur zur Ansicht')).toBeVisible()
  await expect(editor.locator('.taskcard button:not(.hint)')).toHaveCount(0)
  expect(
    (
      await post(editor, '/de/admin/verlauf?/restore', {
        kind: 'campaign',
        base: revised.version,
        revision: ready.version,
        entity: id,
      })
    ).status(),
  ).toBe(409)
  simulate(late, 'paid')
  await openTask(editor, '/de/admin/beitraege/' + late)
  await expect(editor.locator('.taskcard [role=alert]')).toContainText('Unerwartete Zahlung')
  const ref = crypto.randomUUID()
  simulate(paid, 'refund', ref, '250')
  simulate(paid, 'refund', ref, '250')
  await guest.goto(live)
  await expect(guest.locator('form')).toHaveCount(0)
  await expect(guest.locator('progress')).toHaveAttribute('value', '1000')
  await expect(guest.locator('.meter')).toContainText('Erstattungen 2,50 CHF')
  await openTask(editor, path)
  await expect(editor.locator('.taskcard progress')).toHaveAttribute('value', '1000')
  await expect(editor.locator('main')).toContainText('Erstattungen 2,50 CHF')
  await reader.goto('/de/admin/aktionen')
  await expect(row).toContainText('Abgeschlossen')
  await row.click()
  await expect(view.locator('.amounts dt')).toHaveText(['Bestätigt', 'Erstattungen', 'Netto'])
  await expect(view.locator('.amounts dd')).toHaveText(['12,50 CHF', '2,50 CHF', '10,00 CHF'])
  await expect(view.locator('form')).toHaveCount(0)
  await expect(view.locator('progress')).toHaveAttribute('value', '1000')
  await expect
    .poll(() => view.locator('img').evaluate((i) => (i as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0)
  for (const width of [1440, 390, 320]) {
    await reader.setViewportSize({ width, height: width === 1440 ? 960 : 844 })
    await expect
      .poll(() => reader.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(width)
    if (process.env.KH_CAT_CAPTURE)
      await reader.screenshot({
        path: '.local/action' + width + '.png',
        fullPage: true,
        animations: 'disabled',
      })
  }
  await reader.close()
  simulate(paid, 'refund', crypto.randomUUID(), '1000')
  await guest.reload()
  await expect(guest.locator('progress')).toHaveAttribute('value', '0')
  const sql = postgres(process.env.DATABASE_URL!)
  try {
    expect(
      await sql`select from campaigns where id=${id} and closes='2032-03-28T22:00Z' and not open and "closedAt" is not null`,
    ).toHaveLength(1)
    expect(
      await sql`select from audit where action='campaign-publish' and target=${ready.version}`,
    ).toHaveLength(1)
    expect(await sql`select from payment_orders where campaign=${id}`).toHaveLength(3)
    expect(
      await sql`select from payment_orders where id=${previous} and status='review'`,
    ).toHaveLength(1)
    await expect(
      sql`update campaign_revisions set target=1 where version=${revised.version}`,
    ).rejects.toThrow('Immutable campaign revision')
  } finally {
    await sql.end()
  }
}

async function restoreJourney(
  editor: Page,
  visitor: Page,
  edit: string,
  other: string,
  capture: (name: string) => Promise<void>,
) {
  const animal = edit.split('/').pop()!,
    history = '/de/admin/verlauf',
    live = '/de/katzen/' + animal
  const headers = { Origin: new URL(editor.url()).origin, Accept: 'text/html' }
  const post = (page: Page, url: string, form: Record<string, string>) =>
    page.request.post(url, { headers, form, maxRedirects: 0 })
  const save = async () => {
    if (await editor.locator('[name=rights]').isVisible())
      await editor.locator('[name=rights]').check()
    await editor.getByText('Entwurf speichern und prüfen').click()
    await review(editor)
    return editor.locator('[name=approval]').inputValue()
  }
  await openTask(editor, edit)
  await expandSections(editor)
  const revision = await editor.locator('[name=base]').inputValue()
  await editor.locator('[name=story]').fill('Milo spielt im Garten.')
  const approval = await save()
  await editor.locator('.final button').click()
  await outcome(editor)
  await expect(editor).toHaveURL(new RegExp(live + '$'))
  await editor.goto('/de/admin')
  await openTask(editor, '/de/admin/verlauf')
  await expect(editor.locator('.taskcard .record').first()).toContainText(
    'Milo · Athen · Version 2',
  )
  await capture('history')
  const row = editor.locator('.taskcard [data-revision="' + revision + '"]')
  const base = await row.locator('[name=base]').inputValue()
  const fields = { entity: animal, revision, base, kind: 'profile' }
  const restore = history + '?/restore'
  expect((await visitor.request.get(history)).status()).toBe(403)
  expect((await post(visitor, restore, fields)).status()).toBe(403)
  expect(
    (await post(editor, restore, { ...fields, entity: other.split('/').pop()! })).status(),
  ).toBe(409)
  await row.getByText('Ansehen →').click()
  await expect(editor.locator('main')).toContainText('Milo liebt die Sonne.')
  await editor.getByText('Als Entwurf öffnen →').click()
  await expect(editor.locator('.taskcard')).toHaveAttribute('data-path', edit)
  expect((await post(editor, restore, fields)).status()).toBe(409)
  await expandSections(editor)
  await expect(editor.locator('[name=story]')).toHaveValue('Milo liebt die Sonne.')
  await expect(editor.locator('[name=rights]')).not.toBeChecked()
  const version = await editor.locator('[name=version]').inputValue()
  expect(
    (await post(editor, edit + '?/publish', { version, approval, confirm: 'publish' })).status(),
  ).toBe(409)
  await visitor.goto(live)
  await expect(visitor.locator('article')).toContainText('Milo spielt im Garten.')
  const fresh = await save()
  expect(fresh).not.toBe(approval)
  await editor.locator('.final button').click()
  await outcome(editor)
  await expect(editor).toHaveURL(new RegExp(live + '$'))
  await visitor.reload()
  await expect(visitor.locator('article')).toContainText('Milo liebt die Sonne.')
  expect((await post(editor, restore, fields)).status()).toBe(409)
  await editor.goto(history + '?entity=' + animal)
  await expect(editor.locator('.record')).toHaveCount(3)
  await editor.locator('.record').first().getByText('Ansehen →').click()
  await editor.getByRole('button', { name: 'Wiederhergestellt aus anzeigen' }).click()
  await expect(editor.locator('[popover]:popover-open code')).toHaveText(revision)
  await editor.keyboard.press('Escape')
  await editor.getByRole('button', { name: 'Vorherige Version anzeigen' }).click()
  await expect(editor.locator('[popover]:popover-open code')).toHaveText(base)
  await editor.keyboard.press('Escape')
  await expect(editor.locator('main')).toContainText('Änderungen · Geschichte')
  await editor.goto(history + '?entity=' + animal + '&before=' + base)
  await expect(editor.locator('.record')).toHaveCount(1)
  await expect(editor.locator('.record')).toHaveAttribute('data-revision', revision)
  const db = postgres(process.env.DATABASE_URL!)
  try {
    expect(
      await db`select from profile_publications where operation=${fresh} and previous=${base} and "restoredFrom"=${revision}`,
    ).toHaveLength(1)
    expect(
      await db`select from audit where action='profile-restored' and target=${version}`,
    ).toHaveLength(1)
    await expect(
      db`update profile_publications set previous=null where revision=${base}`,
    ).rejects.toThrow('Immutable profile publication')
  } finally {
    await db.end()
  }
}
