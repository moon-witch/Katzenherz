import { test, expect, type Page } from '@playwright/test'
import postgres from 'postgres'
import { login } from './login'
async function responsive(page: Page, step: string) {
  await page.evaluate(() => document.fonts.ready)
  for (const width of [320, 390, 820, 1440]) {
    await page.setViewportSize({ width, height: width === 820 ? 1180 : 844 })
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    await expect(page.locator(step === 'code' ? '.digits' : '.continue')).toBeInViewport()
    if (process.env.KH_RESPONSIVE)
      await page.screenshot({
        path: test.info().outputPath(step + width + '.png'),
        animations: 'disabled',
      })
  }
}

test('Account paths retain intent, cancel safely and handle expired, throttled and offline codes', async ({
  page,
}) => {
  const url = process.env.DATABASE_URL!
  if (!/\/kh_test_[a-f0-9]{32}$/.test(url)) throw Error('Use pnpm e2e')
  const sql = postgres(url)
  const email = crypto.randomUUID() + '@example.test'
  const id = '00000000-0000-4000-8000-000000000010'
  try {
    const count = async () => (await sql`select from favourites where "animalId"=${id}`).length
    const original = await count()
    await page.goto('/de/katzen?q=Luna&location=Athen')
    await page.getByRole('button', { name: 'Speichern Luna Athen' }).click()
    await expect(page.locator('h1')).toContainText('Luna merken')
    await expect(page.locator('main')).toContainText('Luna aus Athen')
    await expect(page.locator('[name=email]')).toBeEditable()
    await expect(page.locator('.choices')).toHaveCount(0)
    await page.getByRole('link', { name: 'Zurück', exact: true }).click()
    await expect(page).toHaveURL(/katzen\/.+q=Luna&location=Athen$/)
    expect(await count()).toBe(original)
    await page.goto('/de/anmelden')
    await page.locator('html[data-hydrated=true]').waitFor()
    await responsive(page, 'login')
    await page.locator('[name=email]').fill(email)
    await expect(page.locator('main form')).toContainText('ersten Besuch')
    await page.context().setOffline(true)
    await expect(page.locator('.continue')).toBeDisabled()
    await page.context().setOffline(false)
    await page.locator('.continue').click()
    await expect(page.locator('[name=otp]')).toBeFocused()
    await expect(page.locator('#validity')).toContainText('5 Minuten')
    await expect(page.locator('.slot')).toHaveCount(6)
    await expect(page.locator('.continue')).toBeHidden()
    await expect(page.locator('.previous')).toHaveText('Andere E-Mail-Adresse eingeben')
    await responsive(page, 'code')
    const expired =
      await sql`update verifications set "expiresAt"=now()-interval '1 minute' where identifier like ${'%' + email}`
    expect(expired.count).toBeGreaterThan(0)
    await page.locator('[name=otp]').pressSequentially('123')
    await expect(page.locator('.slot.filled')).toHaveCount(3)
    await page.keyboard.press('Backspace')
    await expect(page.locator('.slot').nth(2)).toHaveClass(/current/)
    await page.keyboard.type('3456')
    await expect(page.getByRole('alert')).toContainText('abgelaufen')
    let attempts = 0
    page.on('request', (req) => {
      if (req.method() === 'POST' && req.url().endsWith('/anmelden')) attempts++
    })
    const pasted = page.waitForResponse(
      (res) => res.request().method() === 'POST' && res.url().endsWith('/anmelden'),
      { timeout: 5000 },
    )
    await page.locator('[name=otp]').evaluate((input) => {
      const transfer = new DataTransfer()
      transfer.setData('text/plain', '123-456')
      input.dispatchEvent(
        new ClipboardEvent('paste', { clipboardData: transfer, bubbles: true, cancelable: true }),
      )
    })
    await pasted
    await expect(page.locator('.slot.filled')).toHaveCount(0)
    expect(attempts).toBe(1)
    await expect(page.getByRole('alert')).toContainText('abgelaufen')
    await page.locator('.resend').click()
    await expect(page.getByRole('alert')).toContainText('Minute')
    await expect(page.getByText('E-Mail-Adresse ändern')).toHaveCount(0)
    await page.locator('.previous').click()
    await expect(page.locator('[name=email]')).toBeFocused()
    await expect(page.locator('[name=email]')).toHaveValue(email)
    await page.goto('/de/schenken?cat=' + id + '&months=12')
    await expect(page.locator('main')).toContainText('12 Monate · CHF 180')
    await login(page, crypto.randomUUID() + '@example.test')
    await expect(page.locator('[name=months]')).toHaveValue('12')
    await expect(page.locator('[name=animal]')).toHaveValue(id)
    await expect(page.locator('[name=rappen]')).toHaveValue('18000')
  } finally {
    await sql.end()
  }
})
