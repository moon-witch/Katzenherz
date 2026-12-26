import { expect, type Page } from '@playwright/test'
import { buildSync } from 'esbuild'
import postgres from 'postgres'

async function storage(page: Page) {
  const content = buildSync({
    entryPoints: ['src/lib/offline/drafts.ts'],
    bundle: true,
    format: 'iife',
    globalName: 'drafts',
    write: false,
  }).outputFiles[0].text
  await page.addScriptTag({ content })
}
export async function sharedPhone(page: Page, supporter: Page) {
  const admin = '/de/admin/seiten/verein'
  const origin = new URL(page.url()).origin
  const denied = async () => {
    const response = await page.request.get(admin)
    expect(response.status()).toBe(403)
    expect(response.headers()['cache-control']).toContain('no-store')
    expect(
      (
        await page.request.post(admin + '?/propose', {
          headers: { Origin: origin },
          form: { field1: 'Old form' },
        })
      ).status(),
    ).toBe(403)
    expect(
      (
        await page.request.post('/api/admin/suggestions', { headers: { Origin: origin }, data: {} })
      ).status(),
    ).toBe(403)
  }
  const db = postgres(process.env.DATABASE_URL!)
  const owner = await db`select "userId" as id from staff where active`
    .then((rows) => rows[0].id as string)
    .finally(() => db.end())
  const tab = await page.context().newPage()
  await tab.goto(admin + '?assistant=1')
  await tab.getByText('Felder im Detail').click()
  await tab.locator('[name=field1]').fill('Private second window')
  await page.goto(admin + '?assistant=1')
  const before = await page.context().cookies()
  await page.locator('[name=field1]').fill('Private first window')
  await page.getByLabel('Minimieren').click()
  await page.locator('header .toggle').click()
  await page.locator('#menu a[href="/de/anmelden"]').click()
  await page.locator('.decision button').first().click()
  await expect(page.locator('[name=field1]')).toHaveValue('Private first window')
  if (!(await page.locator('#menu').isVisible())) await page.locator('header .toggle').click()
  await page.locator('#menu a[href="/de/anmelden"]').click()
  await page.locator('.decision button').last().click()
  await expect(page.locator('[name=logout]')).toBeVisible()
  await storage(page)
  await page.evaluate(async (editor) => {
    for (const id of [editor, 'unrelated'])
      await window.drafts.persist({
        editor: id,
        device: 'phone',
        id: '1',
        baseRevision: null,
        text: 'Draft',
        media: [],
      })
  }, owner)
  await page.locator('[name=logout]').click()
  await page.locator('.decision button').first().click()
  await expect(page.locator('[name=logout]')).toBeEnabled()
  expect(await page.evaluate((id) => window.drafts.pendingDrafts(id), owner)).toBe(1)
  await page.locator('[name=logout]').click()
  await page.locator('.decision button').last().click()
  await expect(page).toHaveURL(/\/de$/)
  await storage(page)
  expect(await page.evaluate((id) => window.drafts.pendingDrafts(id), owner)).toBe(0)
  expect(await page.evaluate(() => window.drafts.pendingDrafts('unrelated'))).toBe(1)
  expect((await page.context().cookies()).some((c) => c.name === 'kh-chat')).toBe(false)
  await tab.bringToFront()
  await expect(tab).toHaveURL(/\/de$/)
  await expect(tab.locator('[name=field1]')).toHaveCount(0)
  await tab.close()
  await page.bringToFront()
  await page.goBack()
  await expect(page.locator('.access-form [name=email]')).toBeVisible()
  await page.goBack()
  await expect(page.locator('[name=field1]')).toHaveCount(0)
  await page.goto('/launch')
  await expect(page).toHaveURL(/\/de$/)
  await denied()
  await page.context().addCookies(before)
  await denied()
  await page.context().clearCookies()
  // Reuse a separately authenticated synthetic supporter on this same device.
  await page.context().addCookies(await supporter.context().cookies())
  await page.goto('/launch')
  await expect(page.locator('header a[href*="/admin"]')).toHaveCount(0)
  expect((await page.request.get('/de/mein-bereich', { maxRedirects: 0 })).status()).toBe(200)
  await denied()
  expect((await page.goto(admin))?.status()).toBe(403)
  await expect(page.locator('[name=field1]')).toHaveCount(0)
}
