import { expect, test, type Page } from '@playwright/test'
async function login(page: Page, email: string) {
  await page.locator('[name=email]').fill(email)
  await page.locator('form button').click()
  await expect(page.locator('[name=otp]')).toBeVisible()
  const api = 'http://127.0.0.1:58025/api/v1/'
  const find = async () => {
    const response = await fetch(api + 'search?query=' + encodeURIComponent('to:' + email))
    const result = await response.json()
    return result.messages[0]?.ID
  }
  await expect.poll(find).toBeTruthy()
  const mail = await (await fetch(api + 'message/' + (await find()))).json()
  await page.locator('[name=otp]').fill(mail.Text.match(/\d{6}/)[0])
  await page.locator('form button').click()
}
test('D8 stack → login → saved across devices', async ({ browser, page }) => {
  const email = crypto.randomUUID() + '@example.test'
  await page.goto('/de/katzen')
  await expect(page.locator('article')).toHaveCount(4)
  await page.getByRole('button', { name: 'Speichern Luna Athen' }).click()
  await login(page, email)
  await expect(page).toHaveURL(/favoriten$/)
  await expect(page.locator('article')).toHaveCount(1)
  const second = await browser.newPage()
  await second.goto('/de/anmelden')
  await login(second, email)
  await expect(second.locator('article')).toContainText('Athen')
  const other = await browser.newPage()
  await other.goto('/de/anmelden')
  await login(other, crypto.randomUUID() + '@example.test')
  await expect(other).toHaveURL(/favoriten$/)
  await expect(other.locator('article')).toHaveCount(0)
  await second.getByRole('button', { name: /Entfernen/ }).click()
  await page.reload()
  await expect(page.locator('article')).toHaveCount(0)
  await page.goto('/de/anmelden')
  await page.locator('[name=logout]').click()
  await page.goto('/de/mein-bereich/favoriten')
  await expect(page).toHaveURL(/anmelden$/)
  await second.close()
  await other.close()
})
test('F4 login rejects an email-only editor', async ({ page }) => {
  await page.goto('/de/anmelden')
  await login(page, 'editor@example.test')
  await expect(page.getByText(/Passkey/)).toBeVisible()
  for (const method of ['GET', 'POST'])
    expect((await page.request.fetch('/de/admin', { method })).status()).toBe(403)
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
  await page.locator('select[name=age]').selectOption('unknown')
  await page.locator('.filters button').click()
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
