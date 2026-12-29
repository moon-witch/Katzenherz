import { test, expect } from '@playwright/test'
import sharp from 'sharp'
import { locales } from '../../src/lib/i18n'
import { install } from '../../src/lib/navigation/install'
test('W2 a fast profile visit before load still registers the root service worker', async ({
  page,
}) => {
  // The worker registers on window load. Hold the logo while the route depth changes.
  let release!: () => void
  const delayed = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route('**/logo.png', async (route) => {
    await delayed
    await route.continue()
  })
  try {
    await page.goto('/de/katzen', { waitUntil: 'domcontentloaded' })
    await page.locator('html[data-hydrated=true]').waitFor()
    await page
      .locator('.grid h2 a')
      .first()
      .evaluate((a: HTMLAnchorElement) => a.click())
    await page.locator('article.detail').waitFor()
    expect(await page.evaluate(() => document.readyState)).not.toBe('complete')
  } finally {
    release()
  }
  await page.waitForLoadState('load')
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const registration = await navigator.serviceWorker.getRegistration('/')
          return registration?.active && new URL(registration.active.scriptURL).pathname
        }),
      { timeout: 10000 },
    )
    .toBe('/service-worker.js')
})

test('W2 an interrupted worker request retries once without an unhandled rejection', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.name))
  await page.addInitScript(() => {
    const workers = navigator.serviceWorker
    const register = workers.register.bind(workers)
    let attempts = 0
    workers.register = (...args) => {
      document.documentElement.dataset.registrations = String(++attempts)
      if (attempts === 1) return Promise.reject(new TypeError('Interrupted script fetch'))
      return register(...args)
    }
  })
  await page.goto('/de')
  await expect(page.locator('html')).toHaveAttribute('data-registrations', '2')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  expect(errors).toEqual([])
})

test('W2 one app identity, supported icons and a same-origin cold start', async ({
  page,
  browserName,
}) => {
  await page.goto('/el/arbeit/chania')
  await expect(page.locator('header .brand img')).toHaveAttribute('src', '/logo.png')
  const href = await page.locator('link[rel=manifest]').getAttribute('href')
  expect(href).toBe('/manifest.webmanifest')
  const response = await page.request.get(href!)
  expect(response.headers()['content-type']).toContain('application/manifest+json')
  const manifest = await response.json()
  expect(manifest).toMatchObject({
    name: 'KatzenHerz',
    id: '/',
    scope: '/',
    start_url: '/launch',
    display: 'standalone',
  })
  const touch = await page.locator('link[rel=apple-touch-icon]').getAttribute('href')
  const favicons = await page.locator('link[rel=icon]').evaluateAll((links) =>
    links.map((link) => ({
      src: link.getAttribute('href'),
      sizes: link.getAttribute('sizes'),
      purpose: 'favicon',
    })),
  )
  const sizes: string[] = []
  for (const icon of [
    ...favicons,
    ...manifest.icons,
    { src: touch, sizes: '180x180', purpose: 'apple' },
  ]) {
    const url = new URL(icon.src, page.url())
    expect(url.origin).toBe(new URL(page.url()).origin)
    expect(url.pathname).toMatch(/^\/icons\/[\w-]+\.png$/)
    const asset = await page.request.get(icon.src)
    expect(asset.headers()['content-type']).toContain('image/png')
    const image = sharp(await asset.body())
    const { width, height, hasAlpha } = await image.metadata()
    expect(hasAlpha).toBe(true)
    const alpha = await image.clone().extractChannel('alpha').raw().toBuffer()
    expect(alpha.some((a) => a > 100)).toBe(true)
    // Count partial coverage at softened edges, especially at 16px.
    const opacity = alpha.reduce((sum, a) => sum + a, 0) / (255 * alpha.length)
    expect(opacity).toBeLessThan(0.5)
    expect(opacity).toBeGreaterThan(0.08)
    expect(alpha[0]).toBe(0)
    expect(width).toBe(height)
    expect(icon.sizes).toBe(width + 'x' + height)
    sizes.push(icon.purpose + '-' + width)
    const bounds = await image
      .trim({ threshold: 4, lineArt: true })
      .png()
      .toBuffer({ resolveWithObject: true })
    expect(bounds.info.width).toBeGreaterThan(width! * 0.6)
    // The full wordmark is much wider than the heart and cats alone.
    expect(bounds.info.height / bounds.info.width).toBeGreaterThan(0.8)
    if (icon.purpose === 'maskable') {
      // Check the artwork itself, since the corners of its bounding box are empty.
      const centre = (width! - 1) / 2
      let radius = 0
      for (const [i, a] of alpha.entries()) {
        if (a)
          radius = Math.max(
            radius,
            Math.hypot((i % width!) - centre, Math.floor(i / width!) - centre),
          )
      }
      expect(radius).toBeLessThan(width! * 0.4)
    }
  }
  expect(sizes).toEqual(
    expect.arrayContaining([
      'favicon-16',
      'favicon-32',
      'favicon-48',
      'apple-180',
      'any-192',
      'any-512',
      'maskable-512',
    ]),
  )
  if (browserName === 'chromium') {
    const cdp = await page.context().newCDPSession(page)
    const app = await cdp.send('Page.getAppManifest')
    expect(app.errors).toEqual([])
    expect(app.manifest).toMatchObject({
      name: 'KatzenHerz',
      display: 'kStandalone',
      startUrl: new URL('/launch', page.url()).href,
    })
  }
})
test('W2 install guide stays optional and keyboard accessible in all locales', async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const lang of locales) {
    const t = install[lang]
    await page.goto('/' + lang)
    await page.locator('footer').getByRole('link', { name: t.link, exact: true }).click()
    await expect(page).toHaveURL(new RegExp('/' + lang + '/installieren$'))
    await expect(page.locator('main h1')).toContainText(t.title)
    await expect(page.locator('main')).toContainText(t.launch)
    await expect(page.locator('main')).not.toContainText(
      /passkey|redaktion|admin|chat|editor|συντακτικ|συνομιλία|κλειδί/i,
    )
    await page.evaluate(() => document.fonts.ready)
    for (const width of [320, 369, 370, 390, 760, 761, 768, 980, 981, 1020, 1021, 1280, 1440]) {
      await page.setViewportSize({ width, height: width === 1440 ? 960 : 844 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      )
      if (info.project.name === 'chromium' && lang === 'de' && [390, 1440].includes(width))
        await page.screenshot({ path: info.outputPath('install' + width + '.png') })
    }
    await page.setViewportSize({ width: 320, height: 640 })
    for (const summary of await page.locator('summary').all()) await summary.press('Enter')
    await expect(page.locator('details[open]')).toHaveCount(2)
    await expect(page.locator('main')).toContainText('Safari')
    await expect(page.locator('main')).toContainText('Chrome')
    await page.setViewportSize({ width: 844, height: 390 })
    await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(844)
    await page.evaluate(() => (document.documentElement.style.fontSize = ''))
    await expect(page.locator('main .action')).toHaveCount(0)
    await page.locator('header .brand').click()
    await expect(page).toHaveURL(new RegExp('/' + lang + '$'))
  }
})
test('W2 standalone presentation keeps an explicit link and skips redundant steps', async ({
  page,
  browserName,
}) => {
  if (browserName === 'chromium') {
    // Headless Chromium cannot enter installed mode via Playwright.
    await page.addInitScript(() => {
      const media = window.matchMedia.bind(window)
      window.matchMedia = (query) => media(query === '(display-mode: standalone)' ? 'all' : query)
    })
  } else
    await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
  await page.goto('/en/installieren')
  await expect(page.locator('main [role=status]')).toHaveText(install.en.ready)
  await expect(page.locator('main details')).toHaveCount(0)
  await page.goto('/el/arbeit/chania')
  await expect(page).toHaveURL(/el\/arbeit\/chania$/)
  await expect(page.locator('h1')).toBeVisible()
})
test('W2 cold start never accepts a caller-selected destination or a forged editor hint', async ({
  page,
  request,
}) => {
  const url = new URL('/', test.info().project.use.baseURL).origin
  await page.context().addCookies([{ url, name: 'kh-chat', value: 'unknown.helfen.el' }])
  for (const locale of locales) {
    await page.goto('/' + locale + '/installieren')
    const response = await page.request.get('/launch?next=/admin', { maxRedirects: 0 })
    expect(response.status()).toBe(307)
    expect(response.headers()['cache-control']).toContain('no-store')
    expect(response.headers().location).toBe('/' + locale)
    const launch = await page.context().newPage()
    await launch.goto('/launch')
    await expect(launch).toHaveURL(url + '/' + locale)
    await expect(launch.locator('header a[href*="/admin"]')).toHaveCount(0)
    await launch.close()
  }
  const invalid = await request.get('/launch', {
    headers: { cookie: 'kh-locale=invalid' },
    maxRedirects: 0,
  })
  expect(invalid.headers().location).toBe('/de')
})
test('W2 disconnected cold start gives only a neutral retry and never replays a session', async ({
  page,
  context,
}) => {
  await page.goto('/el#arbeit')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.goto('/launch')
  await expect(page).toHaveURL(/\/el$/)
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await context.setOffline(true)
  try {
    const response = await page.goto('/launch')
    expect(response?.status()).toBe(503)
    expect(response?.headers()['cache-control']).toBe('no-store')
    await expect(page.locator('main [role=status]')).toBeVisible()
    await expect(page.locator('a')).toHaveCount(1)
    await expect(page.locator('a')).toHaveAttribute('href', '/launch')
    await expect(page.locator('script,form,img,nav')).toHaveCount(0)
    expect(await page.evaluate(() => caches.keys())).toEqual([])
  } finally {
    await context.setOffline(false)
  }
  await page.locator('a').click()
  await expect(page).toHaveURL(/\/el$/)
  await expect(page.locator('main h1')).toBeVisible()
})
