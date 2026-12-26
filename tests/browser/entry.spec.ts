import { test, expect } from '@playwright/test'
import postgres from 'postgres'
import { login } from './login'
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
    await expect(page.locator('[name=email]')).toHaveCount(0)
    await page.getByRole('link', { name: 'Zurück', exact: true }).click()
    await expect(page).toHaveURL(/katzen\/.+q=Luna&location=Athen$/)
    expect(await count()).toBe(original)
    await page.goto('/de/anmelden')
    await page.locator('html[data-hydrated=true]').waitFor()
    await page.locator('.choices .login').click()
    await page.locator('.switch').click()
    await expect(page.locator('main h2')).toContainText('Kostenlosen Account')
    await page.locator('[name=email]').fill(email)
    await page.context().setOffline(true)
    await expect(page.locator('.continue')).toBeDisabled()
    await page.context().setOffline(false)
    await page.locator('.continue').click()
    await expect(page.locator('[name=otp]')).toBeVisible()
    const expired =
      await sql`update verifications set "expiresAt"=now()-interval '1 minute' where identifier like ${'%' + email}`
    expect(expired.count).toBeGreaterThan(0)
    await page.fill('[name=otp]', '000000')
    await page.locator('.continue').click()
    await expect(page.getByRole('alert')).toContainText('abgelaufen')
    await page.locator('.resend').click()
    await expect(page.getByRole('alert')).toContainText('Minute')
    await page.getByText('E-Mail-Adresse ändern').click()
    await expect(page.locator('[name=email]')).toBeEditable()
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
