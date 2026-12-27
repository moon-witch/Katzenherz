import { test, expect } from '@playwright/test'

test('Crete review keeps its measurements as the figures roll and links to help', async ({
  page,
}) => {
  const path = '/jahresrueckblick-2026'
  for (const width of [390, 820, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/de')
    const note = page.locator('.year-note')
    if (await note.count()) {
      await expect(note).toBeInViewport()
      if (process.env.KH_RESPONSIVE)
        await page.screenshot({ path: test.info().outputPath('note' + width + '.png') })
      await note.click()
      await expect(page).toHaveURL('/de' + path)
    } else await page.goto('/de' + path)
    await page.locator('html[data-hydrated=true]').waitFor()
    await page.evaluate(() => document.fonts.ready)
    const numbers = page.locator('article .number')
    await expect(numbers.locator('.value')).toHaveText([
      '200',
      '80',
      '25',
      '3',
      '1',
      '110',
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
