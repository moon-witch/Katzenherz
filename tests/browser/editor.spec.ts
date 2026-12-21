import { test, expect, type Page } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { login } from './login'
import postgres from 'postgres'
import sharp from 'sharp'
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
  const backupKey = await device(second)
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
  operator('revoke', Buffer.from((await backupKey()).credentialId, 'base64').toString('base64url'))
  await second.close()
})
async function review(page: Page) {
  await expect(page.getByRole('heading', { name: 'Prüfung', exact: true })).toBeVisible()
  const checks = page.locator('form input[type=checkbox]')
  await expect(checks).toHaveCount(9)
  for (const box of await checks.all()) await box.check()
  await page.getByText('Zur Vorschau', { exact: true }).click()
  await expect(page.getByText('Jetzt veröffentlichen')).toBeVisible()
}
test('D2 V4 D8 phone publication → profile → login → saved', async ({ browser, page }, info) => {
  test.setTimeout(90000)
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
  await device(page)
  const id = await begin(page)
  operator('enrol', id)
  await register(page)
  await verify(page)
  await capture('admin')
  await page.getByText('Katzen verwalten →').click()
  await expect(page.getByText('Neue Katze anlegen →')).toBeVisible()
  await capture('animals')
  await page.getByText('Neue Katze anlegen →').click()
  await page.locator('[name=name]').fill('Elio')
  await page.locator('[name=location]').fill('Patras')
  await page.locator('[name=story]').fill('Elio schläft gerne am Fenster.')
  await page.locator('[name=alt]').fill('Synthetische Farbfläche')
  await page.locator('[name=rights]').check()
  await page.locator('[name=available]').check()
  await page.locator('[name=featured]').fill('1')
  await capture('edit')
  const upload = page.locator('[name=photo]')
  await upload.setInputFiles({
    name: 'invalid.jpeg',
    mimeType: 'image/jpeg',
    buffer: Buffer.from('not an image'),
  })
  await page.getByText('Entwurf speichern und prüfen').click()
  await expect(page.getByRole('alert')).toContainText('Foto prüfen')
  const photo = await sharp({
    create: { width: 1250, height: 800, channels: 3, background: '#edb992' },
  })
    .withMetadata()
    .jpeg()
    .toBuffer()
  await upload.setInputFiles({ name: 'test.jpg', mimeType: 'image/jpeg', buffer: photo })
  await page.getByText('Entwurf speichern und prüfen').click()
  await expect(page).toHaveURL(/step=review/)
  const edit = page.url().split('?')[0]
  const animal = edit.split('/').pop()!
  const live = '/de/katzen/' + animal
  const visitor = await browser.newPage()
  const previewImage = await page.locator('main img').getAttribute('src')
  expect((await visitor.request.get(live)).status()).toBe(404)
  expect(
    (await visitor.request.get(previewImage!, { headers: { Range: 'bytes=0-5' } })).status(),
  ).toBe(404)
  expect((await visitor.request.get(edit)).status()).toBe(403)
  expect(
    (await visitor.request.post(edit + '?/publish', { form: { confirm: 'publish' } })).status(),
  ).toBe(403)
  expect((await visitor.request.get('/de/katzen?q=Elio')).status()).toBe(200)
  await capture('review')
  await review(page)
  await page.locator('.languages').getByText('el', { exact: true }).click()
  await expect(page.locator('article')).toContainText('Στα γερμανικά')
  await capture('preview')
  const stale = await page.context().newPage()
  await stale.goto(edit)
  await stale.locator('[name=story]').fill('Elio spielt am Fenster.')
  await stale.getByText('Fassung en', { exact: true }).click()
  await stale.locator('[name=en-story]').fill('Elio plays by the window.')
  await stale.locator('[name=en-alt]').fill('Synthetic colour sample')
  await stale.locator('[name=rights]').check()
  await stale.getByText('Entwurf speichern und prüfen').click()
  await expect(stale).toHaveURL(/step=review/)
  await page.getByText('Jetzt veröffentlichen').click()
  await expect(page.getByRole('alert')).toContainText('veraltet')
  expect((await visitor.request.get(live)).status()).toBe(404)
  await stale.close()
  await page.goto(edit + '?step=review')
  await review(page)
  await page.locator('.languages').getByText('en', { exact: true }).click()
  await expect(page.locator('article')).toContainText('Elio plays by the window.')
  const version = await page.locator('[name=version]').inputValue()
  const approval = await page.locator('[name=approval]').inputValue()
  await page.getByText('Jetzt veröffentlichen').click()
  await expect(page).toHaveURL(new RegExp(live + '$'))
  await expect(page.locator('article')).toContainText('Elio spielt am Fenster.')
  await capture('profile')
  const again = await page.request.post(edit + '?/publish', {
    form: { version, approval, confirm: 'publish' },
    headers: { Origin: new URL(edit).origin, Accept: 'text/html' },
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
  await expect(visitor.locator('article img')).toHaveAttribute('alt', 'Synthetic colour sample')
  await visitor.goto('/el/katzen/' + animal)
  await expect(visitor.locator('article')).toContainText('Στα γερμανικά')
  await visitor.goto(live)
  const image = await visitor.locator('article img').getAttribute('src')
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
  await expect(visitor).toHaveURL(/favoriten$/)
  const other = await browser.newPage()
  await other.goto('/de/anmelden')
  await login(other, email)
  await expect(other.locator('article')).toContainText('Elio')
  const outsider = await browser.newPage()
  await outsider.goto('/de/anmelden')
  await login(outsider, crypto.randomUUID() + '@example.test')
  await expect(outsider).toHaveURL(/favoriten$/)
  await expect(outsider.locator('article')).toHaveCount(0)
  expect((await other.request.get(edit)).status()).toBe(403)
  await page.goto('/de/katzen')
  await expect(page.locator('.front')).toContainText('Elio')
  await expect(page.locator('.arrow')).toHaveCount(0)
  const edits = [edit]
  for (const [rank, name] of ['Milo', 'Nora'].entries()) {
    await page.goto('/de/admin/katzen/neu')
    await page.locator('[name=name]').fill(name)
    await page.locator('[name=location]').fill('Athen')
    await page.locator('[name=story]').fill(name + ' liebt die Sonne.')
    await page.locator('[name=alt]').fill('Testbild ' + name)
    await page.locator('[name=rights]').check()
    await page.locator('[name=available]').check()
    await page.locator('[name=featured]').fill(String(rank + 2))
    await upload.setInputFiles({ name: 'test.jpg', mimeType: 'image/jpeg', buffer: photo })
    await page.getByText('Entwurf speichern und prüfen').click()
    await review(page)
    edits.push(page.url().split('?')[0])
    await page.getByText('Jetzt veröffentlichen').click()
    await expect(page).toHaveURL(/\/de\/katzen\/[a-f0-9-]+$/)
    await expect(page.locator('article h1')).toContainText(name)
    await page.goto('/de/katzen')
    await expect(page.locator('.post')).toHaveCount(rank + 2)
  }
  await page.goto('/de')
  await expect(page.locator('.album a')).toHaveCount(2)
  await capture('home')
  await page.goto('/de/katzen')
  await capture('stack')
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
  for (const path of edits) {
    await page.goto(path)
    await page.locator('[name=listed]').uncheck()
    await page.locator('[name=available]').uncheck()
    await page.locator('[name=rights]').check()
    await page.getByText('Entwurf speichern und prüfen').click()
    await review(page)
    await page.getByText('Jetzt veröffentlichen').click()
    await expect(page).toHaveURL(/admin\/katzen$/)
  }
  await page.goto('/de/katzen')
  await expect(page.locator('.post')).toHaveCount(0)
  expect((await visitor.request.get(live)).status()).toBe(404)
  expect((await visitor.request.get(image!)).status()).toBe(404)
  await Promise.all([visitor.close(), other.close(), outsider.close()])
})
