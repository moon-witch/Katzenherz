import { expect, test, type Page } from '@playwright/test'

// Run only against the isolated browser fixtures. Keep paths, account data and tokens out of reports.
export async function inspectLayout(page: Page, screen: string) {
  if (!process.env.KH_RESPONSIVE) return
  const original = page.viewportSize()!
  const browser = test.info().project.name
  try {
    await page.evaluate(() => document.fonts.ready)
    for (const [width, height] of [
      [320, 640],
      [390, 844],
      [667, 375],
      [768, 1024],
      [1024, 768],
      [1151, 780],
      [1440, 960],
    ]) {
      await page.setViewportSize({ width, height })
      const problems = await page.evaluate(async () => {
        await new Promise(requestAnimationFrame)
        await new Promise(requestAnimationFrame)
        await Promise.allSettled(
          document
            .getAnimations()
            .filter((a) => a.effect?.getTiming().iterations !== Infinity)
            .map((a) => a.finished),
        )
        const found = new Set<string>()
        for (const node of document.querySelectorAll<HTMLElement>(
          'button,a[href],input,textarea,select,summary,h1,h2,h3,nav,[data-tab-content],.taskcard,.member,.workspace',
        )) {
          const rect = node.getBoundingClientRect()
          if (rect.width < 2 || rect.height < 2 || getComputedStyle(node).visibility === 'hidden')
            continue
          const id =
            node.tagName.toLowerCase() +
            '.' +
            [...node.classList].filter((c) => !c.startsWith('svelte-')).join('.')
          if (
            node.scrollWidth > node.clientWidth + 3 &&
            node.clientWidth &&
            !node.matches('textarea,input,select,.brand') &&
            !['scroll', 'auto'].includes(getComputedStyle(node).overflowX)
          )
            found.add(id + ' clipped')
          if (
            node.matches('input:not([type=radio],[type=checkbox],[type=hidden]),textarea,select') &&
            innerWidth <= 768 &&
            parseFloat(getComputedStyle(node).fontSize) < 16
          )
            found.add(id + ' zoom')
          if (node.matches('button,summary,nav a') && rect.height < 32) found.add(id + ' small')
          if (
            (rect.left < -2 || rect.right > innerWidth + 2) &&
            rect.bottom > 0 &&
            rect.top < innerHeight
          )
            found.add(id + ' outside')
        }
        for (const menu of document.querySelectorAll<HTMLElement>(
          '.member aside section.sage:has(.member-link)',
        ))
          for (const row of menu.querySelectorAll('a')) {
            if (
              row.getBoundingClientRect().width <
              menu.clientWidth - 2 * parseFloat(getComputedStyle(menu).paddingLeft) - 1
            )
              found.add('account link width')
          }
        return { overflow: document.documentElement.scrollWidth - innerWidth, found: [...found] }
      })
      expect.soft(problems.overflow, screen + ' at ' + width).toBeLessThanOrEqual(1)
      if (problems.found.length)
        console.log('LAYOUT', browser, screen, width, problems.found.join(', '))
      if (browser === 'chromium' && [390, 768, 1440].includes(width))
        await page.screenshot({
          path: '.local/responsive/' + screen + '-' + width + '.png',
          animations: 'disabled',
        })
    }
  } finally {
    await page.setViewportSize(original)
  }
}

export async function inspectRoutes(source: Page, routes: Record<string, string>) {
  if (!process.env.KH_RESPONSIVE) return
  const probe = await source
    .context()
    .browser()!
    .newPage({
      baseURL: new URL(source.url()).origin,
      storageState: await source.context().storageState(),
    })
  try {
    await probe.emulateMedia({ reducedMotion: 'reduce' })
    for (const [name, url] of Object.entries(routes)) {
      const res = await probe.goto(url)
      expect(res?.status(), name).toBe(200)
      await probe.locator('html[data-hydrated=true]').waitFor()
      await inspectLayout(probe, name)
    }
  } finally {
    await probe.context().close()
    await source.bringToFront()
  }
}
