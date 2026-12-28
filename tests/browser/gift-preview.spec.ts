import { test, expect } from '@playwright/test'
import { login } from './login'

test('Gift picker, certificate styles and long personal messages', async ({ page }, info) => {
  await page.goto('/de/schenken')
  await login(page, crypto.randomUUID() + '@example.test')
  await expect(page).toHaveURL(/\/schenken/)
  await page.locator('form .form-section summary').first().click()
  await page.locator('.gift-cat .selected').click()
  await page.locator('.picker input').fill('Luna')
  const option = page.locator('[data-animal="00000000-0000-4000-8000-000000000011"]')
  await expect(option.locator('img')).toBeVisible()
  await option.click()
  await page.locator('form .form-section summary').nth(1).click()
  await page.locator('[name=sender]').fill('Lea')
  await page.locator('[name=recipient]').fill('Μία')
  await page.locator('textarea').fill('Für dich und Luna.')
  const card = page.locator('.giftcard')
  for (const [style, width] of [
    ['formal', 1440],
    ['cute', 820],
    ['playful', 390],
  ] as const) {
    await page.setViewportSize({ width, height: 960 })
    await page.locator('[name=design][value=' + style + ']').check()
    await expect(card).toHaveAttribute('data-design', style)
    await expect(card).toContainText('Luna')
    await page.evaluate(() => document.fonts.ready)
    await card.screenshot({ path: info.outputPath(style + '.png'), animations: 'disabled' })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  }
  await page.setViewportSize({ width: 320, height: 844 })
  await page.locator('[name=recipient]').fill('W'.repeat(64))
  await page.locator('textarea').fill('W'.repeat(400))
  await expect
    .poll(() =>
      card.evaluate((el) =>
        [...el.querySelectorAll('text')].every((t) => t.getComputedTextLength() <= 660),
      ),
    )
    .toBe(true)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})
