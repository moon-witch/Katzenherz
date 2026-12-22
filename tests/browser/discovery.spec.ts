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
    for (const suffix of ['', '?catalogue=1#catalogue', '?card=' + ids[1]]) {
      await page.goto('/de/katzen' + suffix)
      await expect(page.locator('.post,.count a')).toHaveCount(0)
      await expect(page.locator('.grid article')).toHaveCount(24)
    }
    await page.goto('/de/aktuelles?page=999')
    await expect(page).toHaveURL(/\/de\/aktuelles$/)
    await page.goto('/de/katzen?order=old&page=999')
    await expect(page).toHaveURL(/katzen\?order=old$/)
    await page.goto('/de/katzen')
    const search = page.locator('[name=q]')
    await search.fill('Probe')
    await search.press('Enter')
    await expect(page.locator('.count')).toContainText('27')
    await page.locator('[name=order]').selectOption('za')
    await expect(page.locator('.grid h2').first()).toHaveText('Probe 26')
    const button = page.locator('[aria-controls=facets]')
    await button.click()
    await page.selectOption('[name=age]', 'adult')
    await page.locator('.cancel').click()
    await expect(button).toBeFocused()
    await button.click()
    await page.selectOption('[name=location]', 'Patras')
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
    await expect(page.locator('.count')).toContainText('· 0')
    await page.locator('.count a').click()
    await expect(page).toHaveURL(/\/de\/katzen$/)
  } finally {
    await sql`update animals set listed=false where id in ${sql(ids)}`
    await sql.end()
  }
})
