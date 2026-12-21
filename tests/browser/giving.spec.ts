import postgres from 'postgres'
import { test, expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { login } from './login'

const cat = '00000000-0000-4000-8000-000000000010'
function provider(id: string, state: string) {
  if (!process.env.DATABASE_URL?.match(/\/kh_test_[a-f0-9]{32}$/)) throw Error('Use pnpm e2e')
  execFileSync('pnpm', ['provider', id, state], { stdio: 'pipe' })
}
test('D3 D4 checkout, owner-only pending return and independent cancellation', async ({
  browser,
  page,
  browserName,
}, info) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/de/katzen/' + cat)
  await page.getByText('Patenschaft übernehmen').click()
  await login(page, crypto.randomUUID() + '@example.test')
  await expect(page).toHaveURL(new RegExp('/de/patenschaft/' + cat + '$'))
  await expect(page.getByText('CHF 15 pro Monat')).toBeVisible()
  for (const width of [1440, 320, 768, 1024, 390]) {
    await page.setViewportSize({ width, height: width === 1440 ? 960 : 844 })
    await page.evaluate(() => document.fonts.ready)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    if ([390, 1440].includes(width))
      await page.screenshot({ path: info.outputPath('checkout' + width + '.png') })
  }
  const method = browserName === 'chromium' ? 'PayPal' : 'TWINT'
  const origin = new URL(page.url()).origin
  for (const value of ['1499', '1501']) {
    const response = await page.request.post(page.url(), {
      headers: { Origin: origin, Accept: 'text/html' },
      form: { method, consent: 'yes', key: crypto.randomUUID(), rappen: value },
    })
    expect(response.status()).toBe(400)
  }
  await page.getByLabel(method).check()
  await page.locator('[name=consent]').check()
  await page.getByText('Weiter →').click()
  await expect(page.getByText('Bestätigung ausstehend')).toBeVisible()
  const url = page.url()
  const id = await page.locator('code').innerText()
  await page.goto(url + '?status=paid')
  await expect(page.getByText('Bestätigung ausstehend')).toBeVisible()
  const outsider = await browser.newPage()
  expect((await outsider.request.get(url)).status()).toBe(404)
  provider(id, 'paid')
  await page.reload()
  await expect(page.getByText('Zahlung bestätigt')).toBeVisible()
  await page.goto('/de/mein-bereich/zahlungen')
  await expect(page.locator('main section')).toContainText('Luna')
  const sql = postgres(process.env.DATABASE_URL!)
  try {
    await sql`update mandates set anchor=now()-interval '1 month 2 days',due=now()-interval '1 day' where contract=${id}`
    provider(id, 'failed')
    await page.reload()
    await page.locator('section .action').click()
    await expect(page.getByText(/Weitere Versuche/)).toBeVisible()
    for (const width of [1440, 320, 768, 1024, 390]) {
      await page.setViewportSize({ width, height: width === 1440 ? 960 : 844 })
      await page.evaluate(() => document.fonts.ready)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      if ([390, 1440].includes(width))
        await page.screenshot({ path: info.outputPath('retry' + width + '.png') })
    }
    await page.locator('form button').click()
    await expect(page.getByRole('status')).toContainText('Bestätigung ausstehend')
    provider(id, 'timeout')
    await page.locator('form button').click()
    await expect(page.getByRole('heading', { name: /Zahlung bestätigt/ })).toBeVisible()
    expect(await sql`select from ledger where intent=${id} and accepted`).toHaveLength(2)
    await page.goto('/de/mein-bereich/zahlungen')
  } finally {
    await sql.end()
  }
  await page.getByText('Patenschaft kündigen').click()
  await page.getByText('Kündigung bestätigen').click()
  await expect(page.getByText(/Kündigung angefragt/)).toBeVisible()
  provider(id, 'cancelled')
  await page.reload()
  await expect(page.getByText(/Gekündigt/)).toBeVisible()
  await outsider.close()
})
test('D5 D6 guest campaign settlement and refund', async ({ page, browser }) => {
  await page.goto('/de/spenden')
  await page.getByText(/Warme Plätze/).click()
  await expect(page).toHaveURL(/aktionen\/winter$/)
  await page.locator('[name=amount]').fill('8,25')
  await page.getByLabel('TWINT').check()
  await page.getByText('Weiter →').click()
  await expect(page.getByText('Bestätigung ausstehend')).toBeVisible()
  const id = await page.locator('code').innerText()
  const outsider = await browser.newPage()
  expect((await outsider.request.get(page.url())).status()).toBe(404)
  provider(id, 'paid')
  await page.reload()
  await expect(page.getByText('Zahlung bestätigt')).toBeVisible()
  provider(id, 'refund')
  await page.reload()
  await expect(page.getByText('Erstattet')).toBeVisible()
  await outsider.close()
})
