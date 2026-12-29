import { test, expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import postgres from 'postgres'
import { inspectLayout } from './journeys/responsive'
import { login } from './login'

test('custom monthly amount, next renewal, public thank-you and withdrawal', async ({
  page,
  browser,
}, info) => {
  if (!process.env.DATABASE_URL?.match(/\/kh_test_[a-f0-9]{32}$/)) throw Error('Use pnpm e2e')
  const sql = postgres(process.env.DATABASE_URL)
  const cat = '00000000-0000-4000-8000-000000000010'
  const profile = '/de/katzen/' + cat
  const visitor = await browser.newPage()
  const name = info.project.name === 'chromium' ? 'Anna Rose' : 'Mia Rose'
  try {
    await visitor.goto(profile)
    await visitor.locator('.benefits summary').click()
    await expect(visitor.locator('.benefits')).toContainText('Flohschutz')
    await page.goto('/de/patenschaft/' + cat)
    await login(page, crypto.randomUUID() + '@example.test')
    const options = page.locator('.monthly-options')
    await expect(options.locator('[name=monthly]')).toHaveValue('15')
    await options.getByText('Wunschbetrag').click()
    const custom = options.locator('[name=monthly]')
    await custom.fill('14.99')
    expect(await custom.evaluate((n: HTMLInputElement) => n.validity.valid)).toBe(false)
    await custom.fill('25,55')
    await page.locator('[name=consent]').check()
    await custom.fill('45,00')
    await expect(page.locator('[name=consent]')).not.toBeChecked()
    for (const width of [320, 390, 820, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      await page.evaluate(() => document.fonts.ready)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      await page.screenshot({ path: info.outputPath('amount-' + width + '.png'), fullPage: true })
    }
    await page.locator('[name=consent]').check()
    await page.getByLabel('TWINT').check()
    await page.getByText('Weiter →').click()
    const id = await page.locator('code').innerText()
    const pay = () => execFileSync('pnpm', ['provider', id, 'paid'], { stdio: 'pipe' })
    pay()
    await page.goto('/de/patenschaft/' + cat)
    await expect(page).toHaveURL(/patenschaften$/)
    const plan = page.locator('[data-contract]')
    await page.goto('/de/mein-bereich/zahlungen')
    const change = async (value: string) => {
      if (!(await plan.locator('.controls[open]').count()))
        await plan.locator('.controls > summary').click()
      await plan.locator('.edit').click()
      await plan.locator('[name=monthly]').fill(value)
      if (value === '50') await inspectLayout(page, 'memberAmount')
      await plan.locator('button[aria-label="Änderung bestätigen"]').click()
      await expect(page.locator('dialog.decision')).toContainText(value + ',00')
      await page.locator('dialog.decision button').last().click()
      await expect(plan).toContainText('Ab der nächsten Zahlung')
    }
    await change('50')
    await expect(page.getByText('Änderung gespeichert.')).toBeVisible()
    await expect(plan).toContainText('Ab der nächsten Zahlung')
    await visitor.goto(profile)
    await expect(visitor.locator('main')).not.toContainText(name)
    expect((await sql`select amount from ledger where intent=${id}`).map((e) => e.amount)).toEqual([
      4500,
    ])
    await sql`update mandates set anchor=now()-interval '1 month 1 day',due=now()-interval '1 day' where contract=${id}`
    pay()
    expect(
      (await sql`select amount from ledger where intent=${id} and accepted order by period`).map(
        (e) => e.amount,
      ),
    ).toEqual([4500, 5000])
    await page.goto('/de/mein-bereich/konto')
    const credit = page.locator('.acknowledgement')
    await credit.locator('summary').click()
    await credit.locator('input[type=checkbox]').check()
    await credit.locator('input[maxlength]').fill(name)
    await credit.locator('input[maxlength]').blur()
    await inspectLayout(page, 'memberRecognition')
    await expect(credit.getByRole('status')).toContainText('Gespeichert')
    const version = (
      await sql`select version from recognition_versions v join payment_orders o on o.payer=v.person and v.animal=o.animal where o.id=${id}`
    )[0].version
    await visitor.reload()
    const catName = await visitor.locator('article h1 em').innerText()
    await expect(visitor.locator('.thanks h2')).toHaveText(
      'Ein besonderes Dankeschön von ' + catName + ' geht an:',
    )
    await expect(visitor.locator('.thanks')).toContainText(name)
    await page.goto('/de/mein-bereich/zahlungen')
    await change('15')
    await visitor.reload()
    await expect(visitor.locator('.thanks')).toContainText(name)
    await page.goto('/de/mein-bereich/konto')
    await credit.locator('summary').click()
    await credit.locator('input[type=checkbox]').uncheck()
    await expect(credit.getByRole('status')).toContainText('Gespeichert')
    const stale = await page.request.post('/de/mein-bereich/patenschaften?/update', {
      headers: { Origin: new URL(page.url()).origin, Accept: 'text/html' },
      form: { animal: cat, publish: 'yes', op: 'name', display: name, consentVersion: version },
    })
    expect(stale.status()).toBe(409)
    await visitor.reload()
    await expect(visitor.locator('main')).not.toContainText(name)
  } finally {
    await visitor.close()
    await sql.end()
  }
})
