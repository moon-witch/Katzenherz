import { test, expect } from '@playwright/test'
import postgres from 'postgres'
test('Catalogue uses one stable result set for direct and legacy links, facets and Back', async ({
  page,
}) => {
  const url = process.env.DATABASE_URL!
  if (!/\/kh_test_[a-f0-9]{32}$/.test(url)) throw Error('Use pnpm e2e')
  const sql = postgres(url)
  const ids = Array.from({ length: 27 }, () => crypto.randomUUID())
  try {
    for (const [i, id] of ids.entries()) {
      await sql`insert into animals(id,name,sex,"locationId",listed) select ${id},${'Probe ' + String(i).padStart(2, '0')},'w',id,true from locations where name='Patras'`
      await sql`insert into profiles("animalId",author,story,"publishedAt",current) select ${id},"userId",'Test',now(),true from staff where active`
    }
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
    await expect(page.locator('.pager progress')).toHaveAttribute('value', '24')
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
      [1440, 960],
    ]) {
      await page.setViewportSize({ width, height })
      await page.goto('/de/katzen')
      await page.waitForSelector('html[data-hydrated=true]')
      await page.evaluate(() => document.fonts.ready.then(() => true))
      expect(
        await page
          .locator('.quick > *')
          .evaluateAll((nodes) => nodes.every((n) => n.scrollWidth <= n.clientWidth + 1)),
      ).toBe(true)
      const scroll = async (y: number) => page.evaluate((y) => scrollTo(0, y), y)
      const aligned = (shown: boolean) =>
        page.evaluate((shown) => {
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
      await page.waitForTimeout(220)
      expect(await aligned(false)).toBe(true)
      await scroll(935)
      await expect.poll(() => aligned(true)).toBe(true)
      // A locator click scrolls sticky elements into view before dispatching.
      const trigger = await page.locator('[aria-controls=facets]').boundingBox()
      if (!trigger) throw Error('Missing filter')
      await page.mouse.click(trigger.x + trigger.width / 2, trigger.y + trigger.height / 2)
      await page.selectOption('[name=age]', 'adult')
      await page.locator('.cancel').click()
      await expect(page.locator('[aria-controls=facets]')).toBeFocused()
      await expect.poll(() => page.evaluate(() => scrollY)).toBe(935)
      await page.evaluate(
        () =>
          new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      )
      await scroll(1350)
      await expect.poll(() => aligned(false)).toBe(true)
      const control = page.locator(width === 390 ? 'header .toggle' : 'header .brand')
      await control.evaluate((el) => (el as HTMLElement).focus({ preventScroll: true }))
      await expect.poll(() => aligned(true)).toBe(true)
      if (width === 390) {
        await control.press('Enter')
        await expect(page.locator('#menu')).toBeVisible()
        await page.keyboard.press('Escape')
        await expect(control).toBeFocused()
      }
      await scroll(100000)
      await expect(page.locator('footer .toggle')).toBeInViewport()
      await scroll(0)
    }
    await page.goto('/de/aktuelles?page=999')
    await expect(page).toHaveURL(/\/de\/aktuelles$/)
    await page.goto('/de/katzen?order=old&page=999')
    await expect(page).toHaveURL(/katzen\?order=old$/)
    await page.goto('/de/katzen')
    const search = page.locator('[name=q]')
    await search.fill('Probe')
    await expect(page.locator('.count')).toContainText('27')
    await expect(search).toBeFocused()
    await page.locator('[name=order]').selectOption('za')
    await expect(page.locator('.grid h2').first()).toHaveText('Probe 26')
    const button = page.locator('[aria-controls=facets]')
    await button.click()
    await page.selectOption('[name=age]', 'adult')
    await page.locator('.cancel').click()
    await expect(button).toBeFocused()
    await button.click()
    await page.selectOption('[name=location]', 'Patras')
    await expect(page.locator('.apply')).toContainText('27 Katzen')
    await page.locator('.apply').click()
    await expect(page.locator('.chips')).toContainText('Patras')
    await page.locator('.chips a').click()
    await expect(page).toHaveURL(/katzen\?q=Probe&order=za$/)
    const first = await page.locator('.grid h2 a').evaluateAll((as) => as.map((a) => a.id))
    await page.locator('a[rel=next]').click()
    await expect(page.locator('.grid article')).toHaveCount(3)
    expect(
      new Set([
        ...first,
        ...(await page.locator('.grid h2 a').evaluateAll((as) => as.map((a) => a.id))),
      ]).size,
    ).toBe(27)
    const last = page.locator('.grid h2 a').last()
    await last.click()
    await expect(page).toHaveTitle(/Probe 00 · Patras/)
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
  } finally {
    await sql`update animals set listed=false where id in ${sql(ids)}`
    await sql.end()
  }
})
