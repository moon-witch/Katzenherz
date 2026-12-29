import { login } from './login'
import { test, expect, type Page } from '@playwright/test'
import postgres from 'postgres'
import { execFileSync } from 'node:child_process'
async function pick(page: Page, name: string) {
  await page.locator('html[data-hydrated=true]').waitFor()
  const loaded = page.waitForEvent('load')
  await page.locator('.currencies').getByRole('link', { name, exact: true }).click()
  await loaded
  await page.locator('html[data-hydrated=true]').waitFor()
}
test('Currency follows country independently of language and locks to the payment', async ({
  page,
}) => {
  const address = process.env.DATABASE_URL ?? ''
  if (!/\/kh_test_[a-f0-9]{32}$/.test(address)) throw Error('Use pnpm e2e')
  const db = postgres(address)
  try {
    await db`insert into ecb_rates(day,rate) values((now() at time zone 'Europe/Zurich')::date-1,0.93) on conflict do nothing`
    await page.context().clearCookies()
    await page.setExtraHTTPHeaders({ 'x-forwarded-for': '195.186.1.162' })
    await page.goto('/en')
    await expect(page.locator('main')).toContainText('CHF 15')
    await page.setExtraHTTPHeaders({ 'x-forwarded-for': '195.186.1.162, 8.8.8.8' })
    for (const width of [390, 820, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/de-CH/helfen')
      await expect(page.locator('main')).toContainText('EUR 15')
      await expect(page.locator('main')).not.toContainText('(CHF 15)')
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    }
    await page.goto('/de')
    await expect(
      page.getByRole('heading', { name: 'Was deine 15 Euro bewirken', exact: true }),
    ).toBeVisible()
    await pick(page, 'CHF')
    await expect(page.locator('main')).toContainText('CHF 15')
    await page.goto('/de/katzen')
    await expect(page.locator('.currencies a[aria-current]')).toHaveText('CHF')
    await pick(page, 'Auto')
    await expect(page.locator('.currencies a[aria-current]')).toHaveText('Auto · EUR')
    await page.setExtraHTTPHeaders({ 'x-forwarded-for': '127.0.0.1' })
    await page.goto('/de/spenden?donation=verein')
    await page.locator('.without').click()
    await expect(page.locator('[name=currency]')).toHaveValue('EUR')
    await page.locator('[name=receiptEmail]').fill(crypto.randomUUID() + '@example.test')
    await page.locator('[name=amount]').fill('8,25')
    await expect(page.getByLabel('TWINT')).toHaveCount(0)
    await page.getByLabel('PayPal').check()
    await page.getByRole('button', { name: 'Weiter →', exact: true }).click()
    await page.locator('#donation form button').click()
    const id = await page.locator('code').innerText()
    execFileSync('pnpm', ['provider', id, 'paid'])
    await pick(page, 'CHF')
    await expect(page.locator('main')).toContainText(/8,25\s*EUR/)
    await expect(page.locator('main')).toContainText('Zahlung bestätigt')
    expect(
      await db`select currency,amount,"reportingChf"=round(825*rate) converted from ledger join ecb_rates on day="rateDay" where intent=${id}`,
    ).toMatchObject([{ currency: 'EUR', amount: 825, converted: true }])
  } finally {
    await db.end()
  }
})

test('EUR member checkout retains original sponsorship and gift prices after switching', async ({
  page,
}) => {
  const address = process.env.DATABASE_URL ?? ''
  if (!/\/kh_test_[a-f0-9]{32}$/.test(address)) throw Error('Use pnpm e2e')
  const db = postgres(address)
  try {
    await db`insert into ecb_rates(day,rate) values((now() at time zone 'Europe/Zurich')::date-1,0.93) on conflict do nothing`
    const cat = '00000000-0000-4000-8000-000000000010'
    await page.goto('/de/helfen')
    await pick(page, 'EUR')
    await expect(page.locator('main')).toContainText('EUR 15')
    await page.goto('/de/patenschaft/' + cat)
    await login(page, crypto.randomUUID() + '@example.test')
    const options = page.locator('.monthly-options')
    for (const tier of [15, 25, 50]) await expect(options).toContainText('EUR ' + tier)
    await options.getByText('EUR 25', { exact: true }).click()
    await page.getByLabel('PayPal').check()
    const pay = async () => {
      await page.locator('[name=consent]').check()
      await page.getByRole('button', { name: 'Weiter →', exact: true }).click()
      const id = await page.locator('code').innerText()
      execFileSync('pnpm', ['provider', id, 'paid'], { stdio: 'pipe' })
      await page.reload()
      await expect(page.locator('main')).toContainText('EUR')
    }
    await pay()
    await page.goto('/de/schenken')
    await page.locator('html[data-hydrated=true]').waitFor()
    const sections = page.locator('form .form-section > summary')
    await sections.first().click()
    await sections.nth(1).click()
    await page.locator('.gift-cat .selected').click()
    await page.locator('[data-animal="' + cat + '"]').click()
    await page.locator('[name=sender]').fill('Lea')
    await page.locator('[name=recipient]').fill('Mia')
    await page.locator('textarea').fill('Für dich.')
    await page.locator('[name=months]').selectOption({ index: 1 })
    await expect(page.locator('[name=months]')).toContainText('EUR 90')
    await expect(page.locator('[name=months]')).not.toContainText('CHF')
    await pay()
    await pick(page, 'CHF')
    await expect(page.locator('.currencies a[aria-current]')).toHaveText('CHF')
    await page.goto('/de/mein-bereich/patenschaften#geschenke')
    await expect(page.locator('main')).toContainText(/90,00\s*EUR/)
    await page.goto('/de/mein-bereich/zahlungen')
    await expect(page.locator('main')).toContainText(/25,00\s*EUR/)
    await expect(page.locator('#verlauf .summary strong')).toHaveText(/^115,00\s*EUR$/)
    await expect(page.locator('#verlauf .summary')).not.toContainText('CHF')
    await page.goto('/de/mein-bereich')
    await expect(page.locator('section.amount > strong')).toHaveText(/^115,00\s*EUR$/)
  } finally {
    await db.end()
  }
})
