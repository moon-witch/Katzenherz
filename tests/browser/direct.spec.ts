import { test, expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { login } from './login'
import { operator, begin, register, verify, device } from './editorLogin'
import postgres from 'postgres'
test('Kai links a verified direct donor without charging and only switches after confirmation', async ({
  page,
  browser,
  browserName,
}, info) => {
  test.skip(browserName !== 'chromium', 'CDP passkey')
  test.setTimeout(75000)
  await device(page)
  operator('enrol', await begin(page))
  await register(page)
  await verify(page)
  const sql = postgres(process.env.DATABASE_URL!)
  const donor = await browser.newPage({ viewport: { width: 390, height: 844 } })
  const email = crypto.randomUUID() + '@example.test'
  const cat = '00000000-0000-4000-8000-000000000010'
  page.setDefaultTimeout(7500)
  donor.setDefaultTimeout(7500)
  try {
    await page.locator('.launcher').click()
    const field = page.locator('#assistant').getByLabel('Aufgabe', { exact: true })
    await field.fill('Bestehende Spender einladen')
    await field.press('Enter')
    const card = page.locator('#assistant .migration')
    await card.getByText('Person erfassen').click()
    await card.locator('[name=donorName]').fill('Test Patin')
    await card.locator('[name=email]').fill(email)
    await card.getByText('Weiter zur Unterstützung').click()
    await card.getByText('+ Patenschaft hinzufügen').click()
    await card.locator('[name=animal]').selectOption(cat)
    await card.locator('[name=amount]').fill('52,50')
    await card.locator('[name=starts]').fill('2023-01-15')
    await card.getByText('+ Frühere Spende hinzufügen').click()
    await card.locator('[name=date]').fill('2023-12-01')
    await card.locator('[name=amountPast]').fill('44,50')
    await card.locator('[name=purpose]').fill('Futteraktion')
    await card.getByText('Entwurf speichern und prüfen').click()
    await expect(card.locator('.letter')).toBeVisible()
    await expect(card).toContainText('Futteraktion')
    for (const width of [390, 820, 1440]) {
      await page.setViewportSize({ width, height: 844 })
      await expect(card).toBeVisible()
      expect(await card.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThan(3)
      await page.screenshot({ path: info.outputPath('migration-' + width + '.png') })
    }
    await card.locator('[name=confirm]').first().check()
    await card.getByText('Einladung senden', { exact: true }).click()
    await expect(card).toContainText('Eingeladen')
    const find = async () =>
      (
        await (
          await fetch(
            'http://127.0.0.1:58025/api/v1/search?query=' + encodeURIComponent('to:' + email),
          )
        ).json()
      ).messages[0]?.ID
    await expect.poll(find).toBeTruthy()
    const mail = await (
      await fetch('http://127.0.0.1:58025/api/v1/message/' + (await find()))
    ).json()
    const [attempt] =
      await sql`select a.id,a.outcome from invitation_attempts a join direct_donors d on d.id=a.donor where d.email=${email}`
    expect(attempt.outcome).toBe('accepted')
    expect(mail.MessageID).toContain(attempt.id)
    expect(mail.Text).toContain('/de-CH/mein-bereich')
    expect(mail.Text).not.toContain('Futteraktion')
    await donor.goto('/de-CH/mein-bereich')
    await login(donor, email)
    const connect = donor.getByText('Mit meinem Account verbinden')
    await expect(connect).toBeVisible()
    const [user] = await sql`select id from users where email=${email}`
    const access = async () =>
      (await sql`select direct_access(${user.id},${cat},null,now()) ok`)[0].ok
    const snapshot = async () => {
      const [row] = await sql`select s.amount, s.starts::text as starts, s.relationship,
      (select count(*)::int from sponsor_names where person=${user.id}) as recognition
      from direct_sponsorships s join direct_donors d on d.id=s.donor where d.email=${email} and s.animal=${cat}`
      return row
    }
    const before = await snapshot()
    expect(before).toMatchObject({ amount: 5250, starts: '2023-01-15', recognition: 0 })
    expect(await access()).toBe(false)
    const token = await donor.locator('.direct [name=version]').inputValue()
    const claim = async (viewer = donor) =>
      viewer.request.post('/de-CH/mein-bereich?/connect', {
        headers: { Origin: new URL(donor.url()).origin, Accept: 'text/html' },
        form: { version: token },
      })
    const other = await browser.newPage()
    try {
      await other.goto('/de-CH/mein-bereich')
      await login(other, crypto.randomUUID() + '@example.test')
      await expect(other).toHaveURL(/mein-bereich$/)
      await expect(other.locator('.direct')).toHaveCount(0)
      expect((await claim(other)).status()).toBe(409)
      expect((await other.request.get('/de/admin/uebernahme')).status()).toBe(403)
    } finally {
      await other.close()
    }
    await sql`update direct_donors set sent=now()-interval '15 days' where email=${email}`
    expect((await claim()).status()).toBe(409)
    await card.getByText('Einladung zurückziehen').click()
    await card.locator('details[open] [name=confirm]').check()
    await card.getByText('Zurückziehen und bearbeiten').click()
    await expect(card).toContainText('Schritt 3')
    expect((await claim()).status()).toBe(409)
    await card.locator('[name=confirm]').first().check()
    await card.getByText('Einladung senden', { exact: true }).click()
    await expect(card).toContainText('Eingeladen')
    expect((await claim()).status()).toBe(409)
    await donor.reload()
    await connect.click()
    await expect(donor.locator('.direct a').first()).toBeVisible()
    expect(await access()).toBe(true)
    expect(await snapshot()).toEqual(before)
    expect(await sql`select from payment_orders where payer=${user.id}`).toHaveLength(0)
    expect(
      await sql`select from supporters where animal=${cat} and person=${user.id}`,
    ).toHaveLength(1)
    expect(
      await sql`select from account_animals where animal=${cat} and person=${user.id}`,
    ).toHaveLength(1)
    await donor.goto('/de-CH/mein-bereich/patenschaften')
    await expect(donor.locator('.direct')).toContainText('Futteraktion')
    await donor.getByText(/Auf monatliche Onlinezahlung/).click()
    await expect(donor.locator('[name=monthly]')).toHaveValue('52.50')
    await donor.locator('[name=consent]').check()
    await donor.getByLabel('PayPal').check()
    const origin = new URL(donor.url()).origin
    expect(
      (
        await donor.request.post(donor.url(), {
          headers: { Origin: origin, Accept: 'text/html' },
          form: {
            currency: 'CHF',
            method: 'PayPal',
            key: crypto.randomUUID(),
            monthly: '52.50',
            consent: 'yes',
          },
        })
      ).status(),
    ).toBe(400)
    await donor.locator('[name=transfer]').check()
    await donor.getByText('Weiter →').click()
    const order = await donor.locator('code').innerText()
    expect(await access()).toBe(true)
    expect(await snapshot()).toEqual(before)
    const duplicate = await donor.request.post('/de-CH/patenschaft/' + cat, {
      headers: { Origin: origin, Accept: 'text/html' },
      form: {
        currency: 'CHF',
        method: 'PayPal',
        key: crypto.randomUUID(),
        monthly: '52.50',
        consent: 'yes',
        transfer: 'yes',
      },
    })
    // The checkout page redirects the donor back to their existing pending order.
    expect(duplicate.url()).toBe(origin + '/de-CH/beitrag/' + order)
    expect(await sql`select id from payment_orders where payer=${user.id}`).toHaveLength(1)
    execFileSync('pnpm', ['provider', order, 'paid'], { stdio: 'pipe' })
    expect(await access()).toBe(false)
    expect(await snapshot()).toEqual(before)
    expect((await sql`select has_access(${user.id},${cat},null,now()) ok`)[0].ok).toBe(true)
    await donor.goto('/de-CH/mein-bereich/patenschaften')
    await expect(donor.locator('.direct')).toContainText('Auf Onlinezahlung umgestellt')
    const year = '/de/admin/beitraege/jahresabschluss?year=2023'
    expect((await donor.request.get(year)).status()).toBe(403)
    await page.goto(year)
    const review = page
      .locator('section')
      .filter({ has: page.getByRole('heading', { name: new RegExp(email) }) })
      .last()
    await expect(review).toContainText('Überweisung')
    await expect(review).toContainText(/44[.,]50/)
    for (const width of [390, 820, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      expect(await review.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThan(3)
      await page.screenshot({ path: info.outputPath('year-' + width + '.png') })
    }
    const records = () => sql`select state from annual_statements where recipient=${email}`
    expect(await records()).toHaveLength(0)
    const archive = '/de-CH/mein-bereich/bescheinigungen'
    const pdf = '/api/bescheinigungen/2023'
    await donor.goto(archive)
    await expect(donor.locator('.year').filter({ hasText: '2023' })).toContainText(
      'Noch nicht ausgestellt',
    )
    expect((await donor.request.get(pdf)).status()).toBe(404)
    await review.locator('[name=approve]').check()
    await review.getByRole('button', { name: 'Freigeben und per E-Mail senden' }).click()
    await expect(page.getByText('Für den Versand vorgemerkt.')).toBeVisible()
    execFileSync('pnpm', ['worker', '--drain'], { stdio: 'pipe' })
    expect(Array.from(await records())).toEqual([{ state: 'accepted' }])
    await page.reload()
    await expect(review).toContainText('Vom Mailserver angenommen')
    await expect(review.locator('[name=approve]')).toHaveCount(0)
    await donor.reload()
    const file = donor.locator('[download][href="' + pdf + '"]')
    await expect(file).toBeVisible()
    for (const width of [390, 820, 1440]) {
      await donor.setViewportSize({ width, height: 900 })
      expect(await donor.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    }
    const response = await donor.request.get(pdf)
    expect(response.status()).toBe(200)
    expect(response.headers()['cache-control']).toContain('no-store')
    expect(response.headers()['content-type']).toBe('application/pdf')
    expect((await response.body()).subarray(0, 5).toString()).toBe('%PDF-')
    const download = donor.waitForEvent('download')
    await file.click()
    expect((await download).suggestedFilename()).toBe('KatzenHerz-Spendenbescheinigung-2023.pdf')
    expect((await page.request.get(pdf)).status()).toBe(404)
    const unrelated = await browser.newPage()
    expect((await unrelated.request.get(pdf)).status()).toBe(404)
    await unrelated.goto('/de/anmelden')
    await login(unrelated, crypto.randomUUID() + '@example.test')
    await expect(unrelated).toHaveURL(/mein-bereich$/)
    expect((await unrelated.request.get(pdf)).status()).toBe(404)
    await unrelated.close()
  } finally {
    await sql.end()
    await donor.close()
  }
})
