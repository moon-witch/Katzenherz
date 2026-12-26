import { test, expect, type Page } from '@playwright/test'
import postgres from 'postgres'
import { login } from './login'

async function layouts(page: Page, screen: string) {
  await page.locator('html[data-hydrated=true]').waitFor()
  await page.evaluate(() => document.fonts.ready)
  for (const width of [1440, 820, 320, 390]) {
    await page.setViewportSize({ width, height: width === 820 ? 1180 : width === 1440 ? 960 : 844 })
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    if (process.env.KH_RESPONSIVE)
      await page.screenshot({
        path: test.info().outputPath(screen + width + '.png'),
        animations: 'disabled',
      })
  }
}

test('About and help lead to a filtered sponsorship with the chosen monthly amount after login', async ({
  page,
}) => {
  await page.goto('/de/verein')
  await layouts(page, 'about')
  await expect(page.locator('.person')).toHaveCount(3)
  await page.locator('.invitation .action').click()
  await layouts(page, 'help')
  await page.locator('.jump').click()
  await expect(page).toHaveURL(/helfen#hilfe$/)
  await expect(page.locator('#hilfe h2')).toBeInViewport()
  await page.locator('.tiles a').first().click()
  const step = page.locator('.steps [aria-current=step]')
  await expect(step).toContainText('Patenkatze')
  await layouts(page, 'cats')
  await page.locator('.filters [name=q]').fill('Luna')
  await expect(page).toHaveURL(/patenschaft\?.*q=Luna/)
  await page.locator('.albumCard a[href*="/patenschaft/"]').first().click()
  await expect(step).toContainText('Monatsbeitrag')
  await layouts(page, 'tiers')
  await expect(page.locator('[name=tier]')).toHaveCount(4)
  await page.locator('[name=tier]').last().check()
  await page.locator('[name=monthly]').fill('28,50')
  await page.locator('#donation button').click()
  await expect(step).toContainText('Zahlung')
  await login(page, crypto.randomUUID() + '@example.test')
  await expect(page.locator('[name=monthly]')).toHaveValue('28.50')
  await expect(step).toContainText('Zahlung')
  await expect(page.locator('[name=consent]')).not.toBeChecked()
  await layouts(page, 'payment')
  await page.locator('#donation a').first().click()
  await expect(step).toContainText('Monatsbeitrag')
  await expect(page.locator('[name=monthly]')).toHaveValue('28.50')
  await page.locator('#donation button').click()
  await page.locator('[name=consent]').check()
  await page.getByLabel('TWINT').check()
  await page.locator('#donation button').click()
  await expect(page).toHaveURL(/\/beitrag\//)
  await expect(page.locator('main')).toContainText('28,50')
})
test('Donations switch summary and keep the selected campaign through account creation', async ({
  page,
}) => {
  const url = process.env.DATABASE_URL!
  if (!/\/kh_test_[a-f0-9]{32}$/.test(url)) throw Error()
  const sql = postgres(url)
  const id = crypto.randomUUID()
  const pin = crypto.randomUUID()
  try {
    await sql`insert into campaigns(id,slug,title,purpose,target,closes,open) values(${id},${id},'Futter für Athen','Eine Woche Futter',10000,now()+interval '1 day',true)`
    await page.goto('/de/spenden')
    await layouts(page, 'give')
    const summary = page.locator('.causes .summary')
    await expect(summary).toContainText('Eine Woche Futter')
    await sql`insert into kai_compositions(id,actor,selection,published)
      select ${pin},s."userId",jsonb_build_object('campaign',c.id,'story',null,'chania',null,'peristeri',null),now()
      from campaigns c cross join staff s where c.slug='winter' and s.active limit 1`
    await page.reload()
    await page.locator('html[data-hydrated=true]').waitFor()
    await expect(summary).toContainText('wetterfeste')
    await page.locator('.causes select').selectOption(id)
    await expect(summary).toContainText('Eine Woche Futter')
    await page.reload()
    await page.locator('html[data-hydrated=true]').waitFor()
    await expect(summary).toContainText('Eine Woche Futter')
    await page.locator('.general').click()
    await expect(summary).toHaveCount(0)
    await page.locator('.causes select').selectOption(id)
    await expect(summary).toContainText('Eine Woche Futter')
    await page.locator('.account .action').click()
    await expect(page.locator('input[name=mode]')).toHaveValue('create')
    await login(page, crypto.randomUUID() + '@example.test')
    await expect(page.locator('#donation form')).toHaveAttribute('action', '/de/aktionen/' + id)
    await expect(summary).toContainText('Eine Woche Futter')
    await expect(page.locator('[name=receiptEmail]')).toHaveCount(0)
  } finally {
    await sql`delete from kai_compositions where id=${pin}`
    await sql`update campaigns set open=false where id=${id}`
    await sql.end()
  }
})
