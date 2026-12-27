import { test, expect } from '@playwright/test'

test.use({ serviceWorkers: 'block' })
test('Visible sections never restart after navigation and slow photos fade independently', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 960 })
  let release!: () => void
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route('**/photos/dora-aizac.webp', async (route) => {
    await gate
    await route.continue()
  })
  // The about page also shows Dora. Begin on a page without the delayed photo.
  await page.goto('/de/anmelden')
  await page.locator('html[data-hydrated=true]').waitFor()
  await page.evaluate(() => {
    const animate = Element.prototype.animate
    Element.prototype.animate = function (frames, options) {
      const animation = animate.call(this, frames, options)
      if (animation.id === 'photo-in') this.setAttribute('data-faded', 'yes')
      return animation
    }
  })
  await page.locator('header nav a[href="/de/helfen"]').click()
  const hero = page.locator('.help .opening')
  const photo = hero.locator('img')
  try {
    await expect(hero).toBeVisible()
    await expect(photo).toHaveCSS('opacity', '0')
    await hero.evaluate(async (el) => {
      await Promise.all(
        document
          .querySelector('main')!
          .getAnimations()
          .map((a) => a.finished),
      )
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      if (el.hasAttribute('data-reveal') || getComputedStyle(el).opacity !== '1')
        throw Error('Hero restarted')
    })
    await expect(page.locator('.tiles a[data-reveal]')).toHaveCount(0)
  } finally {
    release()
  }
  await expect(photo).toHaveAttribute('data-faded', 'yes')
  await expect(photo).toHaveCSS('opacity', '1')
  await expect(photo).not.toHaveAttribute('data-photo-pending', '')
  const shared = page.locator('.help .shared')
  await shared.evaluate((el) => scrollBy(0, el.getBoundingClientRect().top - innerHeight - 32))
  await expect(shared).toHaveAttribute('data-reveal', /[012]/)
  await page
    .locator('header nav a[href="/de/aktuelles"]')
    .evaluate((a) => (a as HTMLElement).click())
  await page.locator('.diary').waitFor()
  await expect(page.locator('.diary .opening [data-reveal]')).toHaveCount(0)
})

test('Image errors and reduced motion leave content available', async ({ page }) => {
  await page.route('**/photos/dora-aizac.webp', (route) => route.abort())
  await page.goto('/de/helfen')
  const photo = page.locator('.opening img')
  await expect(photo).toHaveCSS('opacity', '1')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.unroute('**/photos/dora-aizac.webp')
  await page.reload()
  await page.locator('html[data-hydrated=true]').waitFor()
  expect(await photo.evaluate((el) => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  await expect(page.locator('.help [data-reveal], .help [data-photo-pending]')).toHaveCount(0)
  expect(
    await page.locator('.help').evaluate((el) => el.getAnimations({ subtree: true }).length),
  ).toBe(0)
})

test('Section links glide to their target and respect reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    await page.emulateMedia({ reducedMotion })
    await page.goto('/de/helfen')
    await page.locator('html[data-hydrated=true]').waitFor()
    await page.evaluate(async () => {
      await document.fonts.ready
      document.querySelector('.jump')!.addEventListener(
        'click',
        () => {
          const start = performance.now()
          let previous = scrollY
          let largest = 0
          document.addEventListener('scroll', () => {
            largest = Math.max(largest, Math.abs(scrollY - previous))
            previous = scrollY
            document.body.dataset.largest = String(largest)
            document.body.dataset.elapsed = String(performance.now() - start)
          })
        },
        { capture: true },
      )
    })
    await page.locator('.jump').click()
    await expect(page).toHaveURL(/#hilfe$/)
    const target = page.locator('#hilfe')
    await expect(target).toBeFocused()
    await expect
      .poll(() =>
        target.evaluate((el) =>
          Math.abs(
            el.getBoundingClientRect().top -
              parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) -
              parseFloat(getComputedStyle(el).scrollMarginTop),
          ),
        ),
      )
      .toBeLessThan(2)
    await expect(page.locator('body')).toHaveAttribute('data-largest', /.+/)
    const motion = await page.evaluate(() => ({
      elapsed: Number(document.body.dataset.elapsed),
      biggestStep: Number(document.body.dataset.largest) / scrollY,
    }))
    if (reducedMotion === 'reduce') expect(motion.biggestStep).toBe(1)
    else {
      expect(motion.elapsed).toBeGreaterThan(480)
      expect(motion.biggestStep).toBeLessThan(0.3)
    }
    await page.goto('about:blank')
  }
})

test('Cat contribution details expand and collapse smoothly with keyboard and reduced motion', async ({
  page,
}) => {
  await page.goto('/de/katzen/00000000-0000-4000-8000-000000000010')
  await page.locator('html[data-hydrated=true]').waitFor()
  const details = page.locator('.benefits')
  const summary = details.locator('summary')
  const panel = details.locator('div')
  await summary.scrollIntoViewIfNeeded()
  for (const key of ['Enter', 'Space']) {
    await summary.press(key)
    await expect
      .poll(
        () =>
          panel.evaluate((node) => node.clientHeight > 0 && node.clientHeight < node.scrollHeight),
        { intervals: [20, 40, 60] },
      )
      .toBe(true)
    await expect.poll(() => panel.evaluate((node) => node.getAnimations().length)).toBe(0)
    await expect(details).toHaveJSProperty('open', key === 'Enter')
  }
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await summary.click()
  await expect(panel).toBeVisible()
  expect(await panel.evaluate((node) => node.getAnimations().length)).toBe(0)
})
