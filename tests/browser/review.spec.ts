import { checkCorner } from './reviewCorner'
import { login } from './login'
import { test, expect } from '@playwright/test'

test('External links keep the help page open', async ({ page, context }) => {
  const teaming = 'https://www.teaming.net/katzenherz'
  await context.route(teaming, (route) => route.fulfill({ contentType: 'text/html', body: 'OK' }))
  await page.goto('/de/helfen')
  const links = page.locator('.teaming a, footer .social a')
  await expect(links).toHaveCount(3)
  for (const link of await links.all()) {
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAttribute('rel', /\bnoopener\b/)
  }
  const opened = context.waitForEvent('page')
  await page.locator('.teaming a').click()
  const tab = await opened
  await expect(tab).toHaveURL(teaming)
  expect(await tab.evaluate(() => window.opener === null)).toBe(true)
  await expect(page).toHaveURL('/de/helfen')
})

test('Crete review keeps its measurements as the figures roll and links to help', async ({
  page,
}) => {
  const path = '/jahresrueckblick-2026'
  for (const width of [390, 820, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/de')
    const note = page.locator('.year-note')
    if (Date.now() < Date.parse('2027-02-01T00:00:00+01:00')) {
      await page.locator('html[data-hydrated=true]').waitFor()
      await expect.poll(() => note.boundingBox()).toMatchObject({ x: 0, y: 0 })
      await expect(note.locator('.paper-corner')).toHaveCSS('animation-name', 'paper-curl')
      await expect(note).toHaveAccessibleName('Jahresrückblick 2026')
      await expect(page.locator('.brand')).toBeInViewport()
      await expect(note).toBeInViewport()
      if (process.env.KH_RESPONSIVE)
        await page.screenshot({ path: test.info().outputPath('note' + width + '.png') })
      await note.click({ position: { x: 34, y: 34 } })
      await expect(page).toHaveURL('/de' + path)
      await expect(page.locator('html.turning-page')).toHaveCount(0)
    } else {
      await expect(note).toHaveCount(0)
      await page.goto('/de' + path)
    }
    await page.locator('html[data-hydrated=true]').waitFor()
    await page.evaluate(() => document.fonts.ready)
    const numbers = page.locator('article .number')
    await expect(numbers.locator('.value')).toHaveText([
      '200',
      '80',
      '25',
      '110',
      '3',
      '1',
      '2',
      '365',
    ])
    const boxes = () =>
      numbers.evaluateAll((nodes) =>
        nodes.map((node) => [node.clientWidth, node.clientHeight, (node as HTMLElement).offsetTop]),
      )
    const before = await boxes()
    for (const node of await numbers.all()) await node.scrollIntoViewIfNeeded()
    await expect(page.locator('article .number.ready')).toHaveCount(8)
    await numbers.evaluateAll(async (nodes) => {
      await Promise.all(
        nodes.flatMap((node) => node.getAnimations({ subtree: true }).map((a) => a.finished)),
      )
    })
    expect(await boxes()).toEqual(before)
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    if (process.env.KH_RESPONSIVE) {
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
      await page.screenshot({
        path: test.info().outputPath('review' + width + '.png'),
        fullPage: true,
      })
    }
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(numbers.first().locator('.value')).toHaveCSS('opacity', '1')
    await page.locator('article .action').click()
    await expect(page).toHaveURL('/de/helfen#hilfe')
    const link = page.locator('.teaming a')
    await expect(link).toHaveAttribute('href', 'https://www.teaming.net/katzenherz')
    await link.scrollIntoViewIfNeeded()
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    if (process.env.KH_RESPONSIVE)
      await page
        .locator('.teaming')
        .screenshot({ path: test.info().outputPath('team' + width + '.png') })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
  }
  expect((await page.request.get(path)).status()).toBe(200)
})

test('The review fits above the navigation in every language', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const lang of ['de', 'de-CH', 'en', 'el']) {
    await page.goto('/' + lang + '/jahresrueckblick-2026')
    await expect(page.locator('.year-note')).toHaveCount(0)
    await page.evaluate(() => document.fonts.ready)
    for (const [width, height] of [
      [320, 690],
      [390, 844],
      [768, 1024],
      [820, 1180],
      [1024, 768],
      [1152, 720],
      [1280, 720],
      [1366, 768],
      [1440, 900],
      [1920, 1080],
    ]) {
      await page.setViewportSize({ width, height })
      await expect(page.locator('article.review')).toBeInViewport({ ratio: 1 })
      await expect(page.locator('article .action')).toBeInViewport({ ratio: 1 })
      if (width <= 1150) {
        const bottom = await page
          .locator('article.review')
          .evaluate((node) => node.getBoundingClientRect().bottom)
        const dock = await page
          .locator('header nav')
          .evaluate((node) => node.getBoundingClientRect().top)
        expect(bottom).toBeLessThanOrEqual(dock)
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    }
  }
})

test('Review corner works across public and member pages', async ({ page }, info) => {
  await page.goto('/de/helfen')
  await checkCorner(page, info, 'public')
  await page.goto('/de/anmelden')
  await login(page, crypto.randomUUID() + '@example.test')
  await expect(page).toHaveURL(/mein-bereich$/)
  await page.goto('/de/mein-bereich/konto')
  await checkCorner(page, info, 'member')
})
