import { expect, type Page, type TestInfo } from '@playwright/test'

export async function checkCorner(page: Page, info: TestInfo, area: string) {
  const corner = page.locator('.year-note')
  if (Date.now() >= Date.parse('2027-02-01T00:00:00+01:00')) {
    await expect(corner).toHaveCount(0)
    return
  }
  const original = page.viewportSize()!
  await page.locator('html[data-hydrated=true]').waitFor()
  await page.evaluate(() => document.fonts.ready)
  await expect(corner).toHaveAccessibleName('Jahresrückblick 2026')
  await expect.poll(() => corner.boundingBox()).toMatchObject({ x: 0, y: 0 })
  for (const width of [320, 390, 820, 1152, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    const control = page.locator(
      width <= 1150 && area === 'admin' ? 'header .toggle' : 'header .brand',
    )
    await expect(control).toBeInViewport()
    await control.click({ trial: true })
    await expect(corner).toBeInViewport()
    const edge = width <= 540 ? 120 : Math.min(158, Math.max(134, width * 0.105))
    const bounds = await corner.boundingBox()
    expect(bounds?.width).toBeCloseTo(edge, 1)
    expect(bounds?.height).toBeCloseTo(edge, 1)
    await page.screenshot({
      path: info.outputPath(area + width + '.png'),
      clip: { x: 0, y: 0, width, height: 185 },
      animations: 'disabled',
    })
  }
  await page.setViewportSize(original)
  await corner.click({ position: { x: 26, y: 26 } })
  await expect(page).toHaveURL(/\/de\/jahresrueckblick-2026$/)
  await expect(page.locator('html.turning-page')).toHaveCount(0)
  await expect(page.locator('article.review')).toBeVisible()
  await expect(corner).toHaveCount(0)
}
