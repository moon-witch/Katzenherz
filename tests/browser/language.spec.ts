import { test, expect } from '@playwright/test'
import { login } from './login'

test('Language follows clean paths and preserves filters, anchors and legacy links', async ({
  page,
}) => {
  const result = await page.goto('/')
  expect(result?.status()).toBe(200)
  await expect(page).toHaveURL('http://localhost:54173/')
  await expect(page.locator('header .cats')).toHaveAttribute('href', '/katzen')
  await page.goto('/katzen?location=Patras#main')
  for (const [i, lang] of ['en', 'el', 'de-CH', 'de'].entries()) {
    await page.setViewportSize({ width: i % 2 ? 390 : 1440, height: 900 })
    await page.locator('html[data-hydrated=true]').waitFor()
    await page.locator('footer .toggle').click()
    await page.locator('#languages [hreflang="' + lang + '"]').click()
    await expect(page.locator('html')).toHaveAttribute('lang', lang)
    await expect(page).toHaveURL('http://localhost:54173/katzen?location=Patras#main')
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('lang', lang)
    await page.locator('.grid h2 a').first().click()
    await expect(page).toHaveURL(/\/katzen\/[a-f0-9-]+\?location=Patras/)
    await expect(page.locator('html')).toHaveAttribute('lang', lang)
    await expect(page.locator('article.detail')).toBeVisible()
    await page.goBack()
    await expect(page.locator('.grid h2 a').first()).toBeVisible()
    await expect(page).toHaveURL(/katzen\?location=Patras/)
  }
  await page.goto('/el/verein')
  await expect(page.locator('html')).toHaveAttribute('lang', 'el')
  await page.goto('/verein')
  await expect(page.locator('html')).toHaveAttribute('lang', 'el')
  await expect(page.locator('header .brand')).toHaveAttribute('href', '/')
  await page.goto('/#arbeit')
  await expect(page).toHaveURL('http://localhost:54173/#arbeit')
  await expect(page.locator('html')).toHaveAttribute('lang', 'el')
  await page.goto('/launch')
  await expect(page).toHaveURL('http://localhost:54173/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'el')
  expect((await page.request.get('/admin')).status()).toBe(403)
})

test('Unprefixed protected links return to the member area after verification', async ({
  page,
}) => {
  await page.goto('/mein-bereich/favoriten?sprache=en')
  await expect(page).toHaveURL(/\/anmelden\?next=favoriten$/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await login(page, crypto.randomUUID() + '@example.test')
  await expect(page).toHaveURL('http://localhost:54173/mein-bereich/favoriten')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.locator('header a[href="/mein-bereich"]:visible')).toHaveCount(1)
  await page.goto('/mein-bereich/konto?profile=1')
  await page.locator('[name=displayName]').fill('Fixture')
  await page.locator('[name=language]').selectOption('el')
  await page.locator('form:has([name=language]) button').click()
  await expect(page).toHaveURL('http://localhost:54173/mein-bereich/konto?saved=1')
  await expect(page.locator('html')).toHaveAttribute('lang', 'el')
  await page.goto('/katzen')
  await expect(page.locator('html')).toHaveAttribute('lang', 'el')
})
