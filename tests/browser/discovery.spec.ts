import { test, expect } from '@playwright/test'
import { catalogueCoats as reviewed } from '../../src/lib/server/animals/catalogueCoats'
import postgres from 'postgres'
// Ensure Playwright can intercept the simulated failed batch in both engines.
test.use({ serviceWorkers: 'block' })
test('Catalogue uses one stable result set for direct and legacy links, facets and Back', async ({
  page,
}) => {
  const url = process.env.DATABASE_URL!
  if (!/\/kh_test_[a-f0-9]{32}$/.test(url)) throw Error('Use pnpm e2e')
  const sql = postgres(url)
  const ids: string[] = Array.from({ length: 53 }, () => crypto.randomUUID())
  const black = Object.keys(reviewed).filter((id) => reviewed[id] === 'black')
  const existing = await sql`select id from animals where id in ${sql(black)}`
  ids[0] = black.find((id) => !existing.some((row) => row.id === id))!
  try {
    for (const [i, id] of ids.entries()) {
      await sql`insert into animals(id,name,sex,"locationId",listed,available) select ${id},${(i < 27 ? 'Probe ' : 'Other ') + String(i).padStart(2, '0')},'w',id,true,true from locations where name='Patras'`
      await sql`insert into profiles("animalId",author,story,"publishedAt",current) select ${id},"userId",'Test',now(),true from staff where active`
    }
    await page.goto('/de/patenschaft?q=Probe&color=black')
    await expect(page.locator('.grid article')).toHaveCount(1)
    await expect(page.locator('.grid h2')).toContainText('Probe 00')
    await page.goto('/de/patenschaft?q=Probe')
    await page.locator('html[data-hydrated=true]').waitFor()
    await expect(page.locator('.grid article')).toHaveCount(24)
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
    await expect(page.locator('.grid article')).toHaveCount(27)
    const chosen = page.locator('.grid article h2 a').last()
    await expect(chosen).toHaveAttribute('href', /^\/de\/patenschaft\//)
    await chosen.click()
    await expect(page.locator('.steps [aria-current=step]')).toContainText('Monatsbeitrag')
    await page.goBack()
    await expect(page.locator('.grid article')).toHaveCount(27)
    await expect(chosen).toBeFocused()
    await page.goto('/de/katzen?page=2&ref=example')
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', /katzen\?page=2$/)
    await expect(page.locator('link[hreflang=en]')).toHaveAttribute('href', /en\/katzen\?page=2$/)
    for (const suffix of ['', '?catalogue=1#catalogue', '?card=' + ids[1]]) {
      await page.goto('/de/katzen' + suffix)
      await expect(page.locator('.post,.count a')).toHaveCount(0)
      await expect(page.locator('.grid article')).toHaveCount(24)
    }
    await expect(page.locator('.tabby')).toHaveCount(0)
    await expect(page.locator('.invite')).toHaveCount(1)
    await expect(page.locator('.pager,main [rel=next],main [rel=prev]')).toHaveCount(0)
    await expect(page.locator('.more progress')).toHaveAttribute('value', '24')
    await page.locator('.quick .surprise').click()
    await expect(page.locator('dialog.pick a')).toHaveAttribute('href', /^\/de\/katzen\//)
    await page.keyboard.press('Escape')
    await expect(page.locator('dialog.pick')).not.toBeVisible()
    await page.setViewportSize({ width: 667, height: 375 })
    await page.goto('/de/katzen')
    await page.locator('html[data-hydrated=true]').waitFor()
    await page.evaluate(() => document.fonts.ready)
    const firstCard = (await page.locator('.grid article').first().boundingBox())!
    const dock = (await page.locator('header nav').boundingBox())!
    expect(dock.y - firstCard.y).toBeGreaterThan(100)
    await page.locator('[aria-controls=facets]').click()
    await page.locator('#facets .cancel').click()
    await expect(page.locator('[aria-controls=facets]')).toBeFocused()
    for (const [width, height] of [
      [390, 844],
      [820, 1050],
      [1440, 960],
    ]) {
      // Isolate history snapshots between screen sizes.
      const screen = await page.context().newPage()
      await screen.setViewportSize({ width, height })
      await screen.goto('/de/katzen')
      await screen.waitForSelector('html[data-hydrated=true]')
      await screen.evaluate(() => document.fonts.ready.then(() => true))
      expect(
        await screen
          .locator('.quick > *')
          .evaluateAll((nodes) => nodes.every((n) => n.scrollWidth <= n.clientWidth + 1)),
      ).toBe(true)
      const scroll = async (y: number) => screen.evaluate((y) => scrollTo(0, y), y)
      const aligned = (shown: boolean) =>
        screen.evaluate((shown) => {
          const rect = (selector: string) =>
            document.querySelector(selector)!.getBoundingClientRect()
          const header = rect('header'),
            bar = rect('.filters'),
            search = rect('[name=q]')
          return (
            Math.abs(shown ? header.top : header.bottom) < 1 &&
            Math.abs(header.bottom - bar.top) < 1 &&
            search.top >= bar.top &&
            search.bottom < innerHeight &&
            (innerWidth > 1150 || rect('header nav').bottom === innerHeight)
          )
        }, shown)
      await scroll(1350)
      await expect.poll(() => aligned(false)).toBe(true)
      await scroll(1346)
      await screen.waitForTimeout(220)
      expect(await aligned(false)).toBe(true)
      await scroll(935)
      await expect.poll(() => aligned(true)).toBe(true)
      // A locator click scrolls sticky elements into view before dispatching.
      const trigger = await screen.locator('[aria-controls=facets]').boundingBox()
      if (!trigger) throw Error('Missing filter')
      await screen.mouse.click(trigger.x + trigger.width / 2, trigger.y + trigger.height / 2)
      await screen.selectOption('[name=color]', 'black')
      await expect(screen.locator('.apply')).toContainText('Eine Katze')
      await screen.selectOption('[name=age]', 'adult')
      await screen.locator('.cancel').click()
      await expect(screen.locator('[aria-controls=facets]')).toBeFocused()
      await expect.poll(() => screen.evaluate(() => scrollY)).toBe(935)
      await screen.evaluate(
        () =>
          new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      )
      await scroll(1350)
      await expect.poll(() => aligned(false)).toBe(true)
      const control = screen.locator(width === 390 ? 'header .toggle' : 'header .brand')
      await control.evaluate((el) => (el as HTMLElement).focus({ preventScroll: true }))
      await expect.poll(() => aligned(true)).toBe(true)
      if (width === 390) {
        await control.press('Enter')
        await expect(screen.locator('#menu')).toBeVisible()
        await screen.keyboard.press('Escape')
        await expect(control).toBeFocused()
      }
      const total = Number(await screen.locator('.more progress').getAttribute('max'))
      const original = await screen.locator('.grid article').first().elementHandle()
      await scroll(100000)
      const beforeAppend = await screen.evaluate(() => scrollY)
      await expect(screen.locator('.grid article')).toHaveCount(48)
      await expect.poll(() => screen.evaluate(() => scrollY)).toBe(beforeAppend)
      await scroll(100000)
      await expect(screen.locator('.grid article')).toHaveCount(total)
      expect(
        await original.evaluate((node) => node === document.querySelector('.grid article')),
      ).toBe(true)
      await original.dispose()
      await expect(screen.locator('.invite')).toHaveCount(1)
      await expect(screen).toHaveURL(/katzen$/)
      await scroll(100000)
      await expect(screen.locator('footer .toggle')).toBeInViewport()
      await scroll(0)
      if (width === 390) {
        await screen.reload()
        await expect(screen.locator('.grid article')).toHaveCount(total)
      }
      await screen.close()
    }
    await page.setViewportSize({ width: 1440, height: 960 })
    await page.bringToFront()
    await page.goto('/de/aktuelles?page=999')
    await expect(page).toHaveURL(/\/de\/aktuelles$/)
    await page.goto('/de/katzen?order=old&page=999')
    await expect(page).toHaveURL(/katzen\?order=old$/)
    await page.goto('/de/katzen')
    const search = page.locator('[name=q]')
    await page.locator('html[data-hydrated=true]').waitFor()
    await expect.poll(() => page.evaluate(() => document.visibilityState)).toBe('visible')
    // WebKit can reposition a focused sticky input. Focus first, then measure
    // only the return triggered by applying a new query.
    await search.click()
    await page.evaluate(() => window.scrollTo(0, 400))
    await expect(page.locator('.filters')).toHaveClass(/pinned/)
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(400)
    await page.evaluate(() => {
      document.addEventListener('scroll', () => {
        if (scrollY > 5 && scrollY < 380) document.body.dataset.returning = 'yes'
      })
    })
    await search.fill('Probe')
    await expect(page.locator('.count')).toContainText('27')
    await expect(search).toBeFocused()
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
    await expect(page.locator('body')).toHaveAttribute('data-returning', 'yes')
    await page.locator('[name=order]').selectOption('za')
    await expect(page.locator('.grid h2').first()).toHaveText('Probe 26')
    const button = page.locator('[aria-controls=facets]')
    await button.click()
    await page.selectOption('[name=age]', 'adult')
    await page.locator('.cancel').click()
    await expect(button).toBeFocused()
    await button.click()
    await page.selectOption('[name=color]', 'black')
    await page.locator('.apply').click()
    await expect(page.locator('.chips')).toContainText('Schwarz')
    await expect(page.locator('.grid article')).toHaveCount(1)
    await page.locator('.chips a').click()
    await expect(page).toHaveURL(/katzen\?q=Probe&order=za$/)
    await button.click()
    await page.selectOption('[name=location]', 'Patras')
    await expect(page.locator('.apply')).toContainText('27 Katzen')
    await page.locator('.apply').click()
    await expect(page.locator('.chips')).toContainText('Patras')
    await page.locator('.chips a').click()
    await expect(page).toHaveURL(/katzen\?q=Probe&order=za$/)
    // Let the outgoing filter finish collapsing before measuring document height.
    await expect(page.locator('.chips a')).toHaveCount(0)
    const first = await page.locator('.grid h2 a').evaluateAll((as) => as.map((a) => a.id))
    await page.route('**/katzen/batch?*', (route) => route.fulfill({ status: 503 }), { times: 1 })
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
    await expect(page.locator('.more button')).toBeVisible()
    await expect(page.locator('.grid article')).toHaveCount(24)
    const retryY = await page.evaluate(() => {
      scrollTo(0, document.documentElement.scrollHeight)
      return scrollY
    })
    await page.locator('.more button').click()
    await expect(page.locator('.grid article')).toHaveCount(27)
    expect(await page.evaluate(() => scrollY)).toBe(retryY)
    await expect(page).toHaveURL(/katzen\?q=Probe&order=za$/)
    const all = await page.locator('.grid h2 a').evaluateAll((as) => as.map((a) => a.id))
    expect(all.slice(0, 24)).toEqual(first)
    expect(new Set(all).size).toBe(27)
    const last = page.locator('.grid h2 a').last()
    await last.scrollIntoViewIfNeeded()
    await last.click()
    await expect(page).toHaveTitle(/Probe 00 · Patras/)
    await page.goBack()
    await expect(page.locator('.grid article')).toHaveCount(27)
    await expect(last).toBeFocused()
    await expect(last).toBeInViewport()
    await last.click()
    await page.locator('a.back').click()
    await expect(last).toBeFocused()
    await expect(page).toHaveURL(/order=za&page=2#cat-/)
    await last.click()
    await expect(page.locator('a.back')).toBeVisible()
    await page.goBack()
    await expect(last).toBeFocused()
    await button.click()
    await page.selectOption('[name=age]', 'adult')
    await page.keyboard.press('Escape')
    await expect(button).toBeFocused()
    await button.click()
    await expect(page.locator('[name=age]')).toHaveValue('')
    await page.locator('h1').click()
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    await search.fill('unmatched')
    await search.press('Enter')
    await expect(page.locator('.count')).toContainText('0 Katzen')
    await expect(page.locator('.empty .action')).toBeVisible()
    await page.locator('.count a').click()
    await expect(page).toHaveURL(/\/de\/katzen$/)
    await page.goto('/de/katzen?q=Probe')
    await page.locator('html[data-hydrated=true]').waitFor()
    await sql`update animals set listed=false where id=${ids[0]}`
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
    await page.getByText('Liste geändert · Aktualisieren').click()
    await expect(page.locator('.grid article')).toHaveCount(26)
    await expect(page.locator('#cat-' + ids[24])).toHaveCount(1)
  } finally {
    await sql`update animals set listed=false where id in ${sql(ids)}`
    await sql.end()
  }
})
