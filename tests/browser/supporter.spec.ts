import { expect, test } from '@playwright/test'
import postgres from 'postgres'
import { login, advanceLoginWindow } from './login'

test('Favourites keep their card width as the list shrinks', async ({ page }) => {
  await page.goto('/de/anmelden')
  await login(page, crypto.randomUUID().slice(0, 8) + '@example.test')
  await expect(page).toHaveURL(/mein-bereich$/)
  await page.goto('/de/katzen')
  await page.locator('html[data-hydrated=true]').waitFor()
  const hearts = page.locator('article .heart button')
  for (let i = 0; i < 3; i++) {
    await hearts.nth(i).click()
    await expect(hearts.nth(i)).toHaveAttribute('aria-pressed', 'true')
  }
  await page.goto('/de/mein-bereich/favoriten')
  await page.locator('html[data-hydrated=true]').waitFor()
  const cards = page.locator('.grid article')
  const widths = new Map<number, number>()
  for (const count of [3, 2, 1]) {
    await expect(cards).toHaveCount(count)
    for (const width of [390, 820, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      const size = await cards.first().evaluate((card) => card.getBoundingClientRect().width)
      if (count === 3) widths.set(width, size)
      else expect(size).toBe(widths.get(width))
    }
    if (count > 1) await hearts.last().click()
  }
})

test('D8 stack → login → saved across devices', async ({ browser, page }) => {
  const email = crypto.randomUUID().slice(0, 8) + '@example.test'
  await page.goto('/de/katzen')
  await expect(page.locator('article')).toHaveCount(4)
  await page.getByRole('button', { name: 'Speichern Luna Athen' }).click()
  await login(page, email)
  await expect(page).toHaveURL(/katzen\/.+saved=1$/)
  await expect(page.getByRole('status')).toContainText('gespeichert')
  const profile = page.url().split('?')[0]
  const detailDocument = await page.evaluate(() => performance.timeOrigin)
  const heart = page.locator('article .heart button')
  for (const pressed of ['false', 'true']) {
    await heart.click()
    await expect(heart).toHaveAttribute('aria-pressed', pressed)
    expect(await page.evaluate(() => performance.timeOrigin)).toBe(detailDocument)
  }
  await page.locator('header .saved').click()
  await expect(page.locator('.member-tabs')).toHaveCount(0)
  await page.locator('header a[href="/de/mein-bereich"]:visible').click()
  const shortcut = page.locator('.welcome a[href="/de/mein-bereich/favoriten"]')
  await expect(shortcut).toContainText('1')
  await shortcut.click()
  await expect(page.locator('article')).toHaveCount(1)
  const second = await browser.newPage()
  await second.goto('/de/mein-bereich/favoriten')
  const blocked = await second.request.post('/de/anmelden', {
    form: { email },
    headers: { Origin: new URL(page.url()).origin, Accept: 'application/json' },
  })
  expect(await blocked.json()).toMatchObject({ type: 'failure', status: 429 })
  await advanceLoginWindow(email)
  await login(second, email)
  await expect(second.locator('article')).toContainText('Athen')
  const other = await browser.newPage()
  await other.goto('/de/anmelden')
  await login(other, crypto.randomUUID() + '@example.test')
  await expect(other).toHaveURL(/mein-bereich$/)
  await expect(other.locator('.saved-cards article')).toHaveCount(0)
  const savedDocument = await second.evaluate(() => performance.timeOrigin)
  await second.getByRole('button', { name: /Entfernen/ }).click()
  await expect(second.locator('article')).toHaveCount(0)
  await expect(second.getByText('Keine Katzen gefunden')).toBeVisible()
  expect(await second.evaluate(() => performance.timeOrigin)).toBe(savedDocument)
  await page.reload()
  await expect(page.locator('article')).toHaveCount(0)
  if (test.info().project.name === 'chromium')
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: width === 1440 ? 960 : 844 })
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: test.info().outputPath('saved' + width + '.png') })
    }
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.locator('.member-tabs')).toHaveCount(0)
  await expect(page.locator('header .saved')).toHaveAttribute('aria-current', 'page')
  await second.setViewportSize({ width: 390, height: 844 })
  await second.goto('/de/katzen')
  await second.locator('html[data-hydrated=true]').waitFor()
  const catalogueDocument = await second.evaluate(() => performance.timeOrigin)
  for (const city of ['Athen', 'Patras']) {
    const save = second.getByRole('button', { name: 'Speichern Luna ' + city })
    await save.evaluate((node) => node.scrollIntoView({ behavior: 'instant', block: 'center' }))
    const offset = await second.evaluate(() => scrollY)
    await save.click()
    await expect(second.getByRole('button', { name: 'Entfernen Luna ' + city })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expect(second.locator('.notice')).toContainText('Luna')
    expect(await second.evaluate(() => performance.timeOrigin)).toBe(catalogueDocument)
    expect(await second.evaluate(() => scrollY)).toBeCloseTo(offset, 0)
  }
  await expect(second.locator('.returning a')).toHaveAttribute('href', '/de/mein-bereich/favoriten')
  for (const city of ['Athen', 'Patras']) {
    await second.getByRole('button', { name: 'Entfernen Luna ' + city }).click()
    await expect(second.getByRole('button', { name: 'Speichern Luna ' + city })).toBeVisible()
  }
  expect(await second.evaluate(() => performance.timeOrigin)).toBe(catalogueDocument)
  await second.setViewportSize({ width: 820, height: 1180 })
  await second.goto('/de/patenschaft')
  await second.locator('html[data-hydrated=true]').waitFor()
  const pickerDocument = await second.evaluate(() => performance.timeOrigin)
  const pickerHeart = second.locator('.albumCard .heart button').first()
  for (const pressed of ['true', 'false']) {
    await pickerHeart.click()
    await expect(pickerHeart).toHaveAttribute('aria-pressed', pressed)
    expect(await second.evaluate(() => performance.timeOrigin)).toBe(pickerDocument)
  }
  await second.goto(profile)
  await expect(second.locator('article .heart button')).toHaveAttribute('aria-pressed', 'false')
  await second.goto('/el/verein')
  await second.goto('/launch')
  await expect(second).toHaveURL(/\/el$/)
  await expect(second.locator('header a[href*="/admin"]')).toHaveCount(0)
  await page.bringToFront()
  await page.goto('/de/mein-bereich')
  const settings = page.locator('main a[href="/de/mein-bereich/konto"]').first()
  await settings.click()
  await expect(page).toHaveURL(/konto$/)
  await page.locator('.form-section > summary').first().click()
  await expect(page.locator('[name=displayName]')).toBeVisible()
  const name = page.locator('[name=displayName]')
  await name.fill('Lea')
  await name.blur()
  for (const width of [1440, 320, 768, 1024, 390]) {
    await page.setViewportSize({ width, height: width === 1440 ? 960 : 844 })
    await page.evaluate(() => document.fonts.ready)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    if ([1440, 390].includes(width))
      await page.screenshot({ path: test.info().outputPath('settings' + width + '.png') })
  }
  const accountDocument = await page.evaluate(() => performance.timeOrigin)
  const verified = page.waitForResponse(
    (response) => response.url().endsWith('/api/session') && response.ok(),
  )
  await page.goBack()
  await verified
  await expect(page).toHaveURL(/\/de\/mein-bereich$/)
  expect(await page.evaluate(() => performance.timeOrigin)).toBe(accountDocument)
  await expect(settings).toBeVisible()
  const ready = page.waitForResponse(
    (response) => response.url().endsWith('/api/session') && response.ok(),
  )
  await page.goto('/de/mein-bereich/konto?notifications=1')
  await ready
  await expect(page.locator('main form').first()).toBeVisible()
  await page.context().setOffline(true)
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(page.locator('.session-cover button')).toBeVisible()
  await expect(page.locator('main')).toBeHidden()
  await page.context().setOffline(false)
  await page.evaluate(() =>
    document.querySelector<HTMLButtonElement>('.session-cover button')?.click(),
  )
  await expect(page.locator('main')).toBeVisible()
  await second.goto('/de/mein-bereich/konto?profile=1')
  const hydrated = second.locator('html[data-hydrated=true]')
  await hydrated.waitFor()
  await second.locator('[name=displayName]').fill('   ')
  await second.locator('[name=language]').selectOption('el')
  const invalid = second.waitForResponse(
    (r) =>
      r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/mein-bereich/konto'),
  )
  await second.locator('main form.paper button').click()
  expect((await invalid).status()).toBe(400)
  await hydrated.waitFor()
  await expect(second.getByRole('alert')).toBeVisible()
  await expect(second.locator('[name=language]')).toHaveValue('el')
  await second.locator('[name=displayName]').fill('Lea')
  await second.locator('main form.paper button').click()
  await expect(second).toHaveURL(/el\/mein-bereich\/konto\?saved=1/)
  await expect(second.locator('main [role=status]')).toBeVisible()
  await page.goto('/de/mein-bereich/konto?profile=1')
  await expect(name).toHaveValue('Lea')
  await expect(page.locator('[name=language]')).toHaveValue('el')
  await other.goto('/de/mein-bereich/konto?profile=1')
  await expect(other.locator('[name=displayName]')).not.toHaveValue('Lea')
  await second.goto('/el/anmelden')
  await second.locator('[name=everywhere]').click()
  await expect(second).toHaveURL(/\/el$/)
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(page).toHaveURL(/\/de$/)
  await page.goBack()
  await expect(page).toHaveURL(/anmelden(\?next=konto)?$/)
  await expect(page.locator('[name=logout]')).toHaveCount(0)
  await page.goto('/launch')
  await expect(page).toHaveURL(/\/de$/)
  expect((await second.request.get('/de/mein-bereich', { maxRedirects: 0 })).status()).toBe(303)
  expect((await other.request.get('/de/mein-bereich', { maxRedirects: 0 })).status()).toBe(200)
  await other.locator('main [name=logout]').click()
  await expect(other).toHaveURL(/\/de$/)
  await other.goBack()
  await expect(other.locator('[name=displayName]')).toHaveCount(0)
  await second.close()
  await other.close()
})
test('F4 login rejects an email-only editor', async ({ page }) => {
  await page.goto('/de/anmelden')
  await login(page, 'editor@example.test')
  await expect(page.getByText(/Passkey/)).toBeVisible()
  await page.goto('/en/anmelden')
  await page.goto('/launch')
  await expect(page).toHaveURL(/\/en\/anmelden$/)
  for (const method of ['GET', 'POST'])
    expect((await page.request.fetch('/de/admin', { method })).status()).toBe(403)
  if (!process.env.DATABASE_URL?.match(/\/kh_test_[a-f0-9]{32}$/)) throw Error('Use pnpm e2e')
  const sql = postgres(process.env.DATABASE_URL)
  try {
    await sql`update sessions set "expiresAt"=now()-interval '1 minute' where "userId" in(select "userId" from staff)`
    const expired = await page.request.get('/launch', { maxRedirects: 0 })
    expect(expired.headers().location).toBe('/en')
    await page.evaluate(() => window.dispatchEvent(new Event('focus')))
    await expect(page).toHaveURL(/\/en$/)
    await expect(page.locator('code')).toHaveCount(0)
  } finally {
    await sql.end()
  }
})
test('login and stack fit narrow and wide layouts', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: width === 1440 ? 960 : 844 })
    for (const route of ['anmelden', 'katzen']) {
      await page.goto('/' + (width === 320 ? 'el' : 'de') + '/' + route)
      await page.evaluate(() => document.fonts.ready)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      if ([390, 1440].includes(width))
        await page.screenshot({ path: info.outputPath(route + width + '.png') })
      await page.keyboard.press('Tab')
      if (info.project.name === 'webkit') await page.locator('.skip').focus()
      await expect(page.locator('.skip')).toBeFocused()
    }
  }
})
test('D1 profile filters, closed availability and draft denial', async ({ page }) => {
  await page.goto('/de/katzen')
  await page.locator('.filters > button').click()
  await page.locator('select[name=age]').selectOption('young')
  await page.keyboard.press('Escape')
  await expect(page.locator('select[name=age]')).toHaveValue('')
  await page.locator('.filters > button').click()
  await page.locator('select[name=age]').selectOption('unknown')
  await page.locator('.filters .apply').click()
  await expect(page).toHaveURL((url) => url.searchParams.get('age') === 'unknown')
  await expect(page.locator('article')).toHaveCount(1)
  await page.locator('article a').click()
  await expect(page.locator('article')).toContainText('Synthetisches Testprofil 2')
  await page.goBack()
  await expect(page.locator('select[name=age]')).toHaveValue('unknown')
  await page.goto('/de/katzen?q=Nino')
  await expect(page.locator('article')).toContainText('Patenschaft geschlossen')
  await page.goto('/de/katzen?q=Theo')
  await expect(page.locator('article')).toHaveCount(0)
  expect((await page.request.get('/de/katzen/00000000-0000-4000-8000-000000000015')).status()).toBe(
    404,
  )
})
