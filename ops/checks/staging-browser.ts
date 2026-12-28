// Fixed destination and no writes. Run authenticated journeys only on disposable fixtures.
import { chromium, webkit, expect, type Browser } from '@playwright/test'
import { showReviewCorner } from '../../src/lib/reviewAvailability'

const origin = 'https://katzenherz-staging.moonwitch.art'
const password = process.env.KH_STAGE_PASSWORD
async function exercise(browser: Browser, width: number, height: number, password: string) {
  const context = await browser.newContext({
    httpCredentials: { origin, username: 'staging', password },
    baseURL: origin,
    viewport: { width, height },
    hasTouch: width < 1000,
    isMobile: width < 1000,
    serviceWorkers: 'block',
  })
  try {
    const page = await context.newPage()
    const cancelled = new Set<string>()
    const failed = new Set<string>()
    let errors = 0,
      writes = 0
    await context.route('**/*', (route) => {
      const request = route.request()
      if (new URL(request.url()).origin !== origin) return route.abort()
      if (!['GET', 'HEAD'].includes(request.method())) {
        writes++
        return route.abort()
      }
      return route.continue()
    })
    const preloadErrors: string[] = []
    page.on('pageerror', (e) => {
      const match = e.message.match(
        /^(?:Error: )?Unable to preload CSS for (https:\/\/[^\s]+\.css)$/,
      )
      if (match) preloadErrors.push(match[1])
      else errors++
    })
    page.on('requestfailed', (r) => {
      if (!r.url().startsWith(origin + '/') || !new URL(r.url()).pathname.endsWith('.css')) return
      if (/cancel|abort|interrupted/i.test(r.failure()?.errorText ?? '')) cancelled.add(r.url())
      else failed.add(r.url())
    })
    page.on('response', (r) => {
      if (r.url().startsWith(origin + '/') && r.status() >= 400 && r.status() !== 401)
        failed.add(r.url())
    })
    const visit = async (path: string) => {
      const response = await page.goto(path, { waitUntil: 'domcontentloaded' })
      expect(response?.status()).toBe(200)
      expect(response?.headers()['x-robots-tag']).toContain('noindex')
      await page.locator('html[data-hydrated=true]').waitFor()
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    }
    const corner = page.locator('.year-note')
    await visit('/de')
    const visible = showReviewCorner('')
    await expect(corner).toHaveCount(visible ? 1 : 0)
    const size = visible ? await corner.evaluate((el) => getComputedStyle(el).width) : null
    for (const path of [
      '/de/katzen',
      '/de/aktuelles',
      '/de/helfen',
      '/de/verein',
      '/de/anmelden',
    ]) {
      await visit(path)
      if (size) await expect(corner).toHaveCSS('width', size)
      else await expect(corner).toHaveCount(0)
    }
    for (const locale of ['de', 'de-CH', 'en', 'el']) {
      await visit('/' + locale + '/jahresrueckblick-2026')
      await expect(corner).toHaveCount(0)
      await expect(page.locator('article.review')).toBeInViewport({ ratio: 1 })
    }
    await visit('/de/spenden?donation=verein')
    await page.locator('.without').click()
    const button = page.locator('.payment-soon button')
    await expect(button).toBeDisabled()
    await button.scrollIntoViewIfNeeded()
    if (width < 1000) {
      const box = await button.boundingBox()
      if (!box) throw Error('Missing button')
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
    } else await button.hover()
    await expect(page.locator('.payment-soon [role=tooltip]')).toBeVisible()
    await expect(page.locator('.payment-soon [role=tooltip]')).toBeInViewport({ ratio: 1 })
    await page.waitForLoadState('load')
    expect((await context.request.get('/de/admin', { maxRedirects: 0 })).status()).toBe(403)
    for (const url of cancelled) {
      const css = await context.request.get(url, { maxRedirects: 0 })
      if (
        css.status() !== 200 ||
        !css.headers()['content-type']?.includes('text/css') ||
        !(await css.body()).length
      )
        failed.add(url)
    }
    // Only classify a preload exception as navigation cancellation if Playwright
    // observed that exact URL abort and our independent GET recovered real CSS.
    for (const url of preloadErrors) if (!cancelled.has(url) || failed.has(url)) errors++
    console.log({
      cancelledPreloadErrors: preloadErrors.filter((url) => cancelled.has(url) && !failed.has(url))
        .length,
      engine: browser.browserType().name(),
      width,
      cancelledStylesheets: cancelled.size,
      failedResources: failed.size,
      errors,
      writes,
    })
    expect(failed.size + errors + writes).toBe(0)
  } finally {
    await context.close()
  }
}
try {
  if (!password) throw Error('Supply KH_STAGE_PASSWORD privately')
  expect((await fetch(origin + '/de', { redirect: 'manual' })).status).toBe(401)
  expect((await fetch(origin + '/healthz', { redirect: 'manual' })).status).toBe(200)
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch()
    try {
      for (const [width, height] of [
        [390, 844],
        [820, 1180],
        [1440, 960],
      ]) {
        console.log(engine.name(), width)
        await exercise(browser, width, height, password)
      }
    } finally {
      await browser.close()
    }
  }
} catch (e) {
  console.error(
    'Staging browser check failed',
    e instanceof Error ? e.message.split('\n')[0].slice(0, 120) : '',
  )
  process.exitCode = 1
}
