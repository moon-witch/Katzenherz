import { inspectLayout } from './journeys/responsive'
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
    await expect(page.locator('#assistant .cap .ai-mode')).toHaveText('Ohne KI')
    await expect(page.locator('#assistant')).not.toContainText('keine Weitergabe an KI')
    const memberEmail = crypto.randomUUID() + '@example.test'
    const member = await browser.newPage()
    try {
      await member.goto('/de/anmelden')
      await login(member, memberEmail)
      await expect(member).toHaveURL(/mein-bereich/)
      const lookup = '/de/admin/uebernahme/suche'
      expect((await member.request.post(lookup, { form: { query: memberEmail } })).status()).toBe(
        403,
      )
      await sql`update users set name='Mira Muster', "websiteLocale"='en' where email=${memberEmail}`
      await page.setViewportSize({ width: 390, height: 844 })
      await card.getByText('Hat einen Account').click()
      const search = card.getByLabel('Account suchen')
      await search.fill('editor@example.test')
      await expect(card).toContainText('Kein bestätigter Account')
      await search.fill('Mira Muster')
      await expect(card.getByText(memberEmail)).toBeVisible()
      await search.fill(memberEmail)
      await card.getByRole('button', { name: /Mira Muster/ }).click()
      await expect(card.locator('[name=language]')).toHaveValue('en')
      await card.getByText('+ Patenschaft').click()
      await expect(card.locator('[name=animal]')).toBeFocused()
      await card.getByText('+ Spende').click()
      await expect(card.locator('[name=date]')).toBeFocused()
      await card.locator('[name=animal]').selectOption(cat)
      await card.locator('[name=starts]').fill('2025-03-05')
      await card.locator('[name=date]').fill('2025-03-06')
      await card.locator('[name=amountPast]').fill('35')
      const donation = card
        .locator('.form-section')
        .filter({ has: page.locator('[name=amountPast]') })
      await expect(donation.locator('summary')).toContainText('CHF 35')
      await donation.locator('summary').click()
      await expect(card.locator('[name=amountPast]')).toBeHidden()
      await donation.locator('summary').press('Enter')
      await expect(card.locator('[name=amountPast]')).toBeVisible()
      for (const width of [390, 820, 1440]) {
        await page.setViewportSize({ width, height: 844 })
        await expect(page.locator('#assistant')).toHaveCSS(
          'width',
          width < 1000 ? width + 'px' : '440px',
        )
        expect(await card.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThan(3)
        await card.screenshot({ path: info.outputPath('assign-' + width + '.png') })
      }
      const panel = page.locator('#assistant')
      const toggle = panel.getByLabel('Breite ändern')
      for (const [wide, width] of [
        [true, 864],
        [false, 440],
      ] as const) {
        const intermediate = await toggle.evaluate(async (button) => {
          const dialog = button.closest('dialog')!
          if (!(button instanceof HTMLButtonElement)) throw Error('Missing resize button')
          button.click()
          await Promise.resolve()
          const animation = dialog
            .getAnimations()
            .find((a) => a instanceof CSSTransition && a.transitionProperty === 'width')
          if (!animation) throw Error('Missing workspace transition')
          animation.currentTime =
            (animation.effect!.getComputedTiming().activeDuration as number) / 2
          return dialog.getBoundingClientRect().width
        })
        expect(intermediate).toBeGreaterThan(440)
        expect(intermediate).toBeLessThan(864)
        await expect(toggle).toHaveAttribute('aria-pressed', String(wide))
        await expect(panel).toHaveCSS('width', width + 'px')
        await expect(card.locator('[name=amountPast]')).toHaveValue('35')
        await expect(card.locator('[name=amountPast]')).toBeInViewport()
      }
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await toggle.click()
      await expect(panel).toHaveCSS('transition-duration', '0s')
      await expect(panel).toHaveCSS('width', '864px')
      await toggle.click()
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await card.getByText('Entwurf speichern und prüfen').click()
      await expect(card.locator('.letter')).toBeVisible()
      await expect(card).toContainText(memberEmail)
      const [draft] =
        await sql`select d.member,d.delivery,s.amount,d.history from direct_donors d join direct_sponsorships s on d.id=s.donor where d.email=${memberEmail}`
      expect(draft).toMatchObject({
        member: null,
        delivery: 'draft',
        amount: 1500,
        history: [{ amount: 3500 }],
      })
      await card.locator('[name=confirm]').first().check()
      await card.getByText('Einladung senden', { exact: true }).click()
      await expect(card).toContainText('Eingeladen')
      await member.goto('/de/mein-bereich')
      await member.getByText('Mit meinem Account verbinden').click()
      await expect(member.locator('.direct a').first()).toBeVisible()
      expect(
        await sql`select d.id from direct_donors d join users u on u.id=d.member where u.email=${memberEmail} and d.delivery='accepted'`,
      ).toHaveLength(1)
      expect(
        await sql`select from payment_orders o join users u on u.id=o.payer where u.email=${memberEmail}`,
      ).toHaveLength(0)
      await expect(card.getByText('Einladung zurückziehen')).toHaveCount(0)
      await card.getByText('Weitere Person einladen').click()
    } finally {
      await member.close()
    }
    await card.getByText('Braucht einen Account').click()
    await card.locator('[name=donorName]').fill('Test Patin')
    await card.locator('[name=email]').fill(email)
    await card.getByText('+ Patenschaft').click()
    await card.locator('[name=animal]').selectOption(cat)
    await card.locator('[name=amount]').fill('52,50')
    await card.locator('[name=starts]').fill('2023-01-15')
    await card.getByText('+ Spende').click()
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
    expect(mail.HTML).toContain('/de-CH/mein-bereich')
    expect(mail.HTML).toContain('cid:heart@katzenherz.ch')
    expect(mail.HTML).not.toContain('Futteraktion')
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
    const claim = async (viewer = donor, current = token) =>
      viewer.request.post('/de-CH/mein-bereich?/connect', {
        headers: { Origin: new URL(donor.url()).origin, Accept: 'text/html' },
        form: { version: current },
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
    await expect(card.getByLabel('Name oder E-Mail suchen')).toHaveCount(0)
    await page.locator('#assistant').getByRole('button', { name: 'Start', exact: true }).click()
    await field.fill('Einladungen verwalten')
    await field.press('Enter')
    await expect(card.getByText('Braucht einen Account')).toHaveCount(0)
    await card.getByLabel('Name oder E-Mail suchen').fill(email)
    await card.getByRole('combobox', { name: 'Status' }).selectOption({ label: 'Eingeladen' })
    await expect(card.locator('a.entry')).toHaveCount(1)
    for (const width of [390, 820, 1440]) {
      await page.setViewportSize({ width, height: 844 })
      expect(await card.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThan(3)
    }
    await card.locator('a.entry').click()
    await expect(card).toContainText('Zuletzt verschickt')
    const version = card.locator('[name=version]').first()
    const previous = await version.inputValue()
    await card.locator('[name=confirm]:visible').check()
    await card.getByText('Einladung erneut senden', { exact: true }).click()
    await expect(version).not.toHaveValue(previous)
    expect((await claim()).status()).toBe(409)
    await donor.reload()
    const renewed = await donor.locator('.direct [name=version]').inputValue()
    await sql`update direct_donors set sent=now()-interval '15 days' where email=${email}`
    expect((await claim()).status()).toBe(409)
    expect((await claim(donor, renewed)).status()).toBe(409)
    await sql`update direct_donors set sent=now() where email=${email}`
    await donor.reload()
    await expect(donor.locator('.direct [name=version]')).toHaveValue(renewed)
    await card.getByText('Einladung zurückziehen', { exact: true }).click()
    await card.locator('details[open] [name=confirm]').check()
    await card.getByText('Einladung zurückziehen und als Entwurf behalten').click()
    await expect(card).toContainText('Einladung prüfen')
    await expect(card).toContainText('Futteraktion')
    expect(await snapshot()).toEqual(before)
    expect((await claim(donor, renewed)).status()).toBe(409)
    await donor.reload()
    await expect(connect).toHaveCount(0)
    await card.locator('[name=confirm]').first().check()
    await card.getByText('Einladung senden', { exact: true }).click()
    await expect(card).toContainText('Eingeladen')
    expect((await claim()).status()).toBe(409)
    await donor.reload()
    await connect.click()
    await expect(donor.locator('.direct a').first()).toBeVisible()
    await expect(donor.locator('.direct a[href$="/katzen/' + cat + '"]')).toBeVisible()
    await expect(donor.locator('.direct')).toContainText(
      'Deine bisherigen Zahlungen bleiben unverändert',
    )
    expect(await access()).toBe(true)
    expect(await snapshot()).toEqual(before)
    expect(await sql`select from payment_orders where payer=${user.id}`).toHaveLength(0)
    expect(
      await sql`select from supporters where animal=${cat} and person=${user.id}`,
    ).toHaveLength(1)
    expect(
      await sql`select from account_animals where animal=${cat} and person=${user.id}`,
    ).toHaveLength(1)
    await donor.goto('/de-CH/mein-bereich/zahlungen')
    await donor.getByText('Überweisungen im Zahlungsverlauf ansehen', { exact: false }).click()
    await expect(
      donor.locator('#verlauf .record').filter({ hasText: 'Futteraktion' }),
    ).toContainText('Überweisung')
    await expect(
      donor.locator('#verlauf .record').filter({ hasText: 'Futteraktion' }),
    ).toContainText('44.50')
    await inspectLayout(donor, 'bankHistory')
    const site = new URL(donor.url()).origin
    await donor.context().addCookies([{ name: 'kh-currency', value: 'EUR', url: site }])
    await donor.reload()
    await donor.getByText(/Auf monatliche Onlinezahlung/).click()
    await expect(donor.locator('.comparison')).toContainText('CHF')
    await expect(donor.locator('.comparison')).toContainText('EUR')
    await expect(donor.locator('.comparison')).toContainText('nicht aus Franken')
    await donor.locator('.comparison').scrollIntoViewIfNeeded()
    await inspectLayout(donor, 'transferConsent')
    await donor.locator('[name=consent]').check()
    await donor.locator('[name=monthly]').fill('63')
    await expect(donor.locator('.comparison')).toContainText('63')
    await expect(donor.locator('[name=consent]')).not.toBeChecked()
    await donor.context().addCookies([{ name: 'kh-currency', value: 'CHF', url: site }])
    await donor.reload()
    await expect(donor.locator('.comparison')).not.toContainText('EUR')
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
    await donor.goto('/de-CH/mein-bereich/zahlungen')
    await expect(donor.locator('.direct')).toContainText('Auf Onlinezahlung umgestellt')
    const year = '/de/admin/beitraege/jahresabschluss?year=2023'
    expect((await donor.request.get(year)).status()).toBe(403)
    await page.goto(year)
    const review = page
      .locator('details')
      .filter({ has: page.locator('summary').filter({ hasText: email }) })
      .last()
    await expect(review.locator('[name=approve]')).toBeHidden()
    await page.getByRole('searchbox', { name: 'Bescheinigungen durchsuchen' }).fill(email)
    await review.locator('summary').click()
    await expect(review.locator('[name=approve]')).toBeVisible()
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
    await donor.getByRole('link', { name: /Für 2023 nachfragen/ }).click()
    const question = donor.locator('dialog[open]')
    await expect(question.locator('textarea')).toHaveValue(/2023/)
    await question.locator('textarea').fill('Ich brauche die Bescheinigung für meine Unterlagen.')
    await expect(question.locator('textarea')).toHaveValue(/Unterlagen/)
    await inspectLayout(donor, 'certificateQuestion')
    await question.getByRole('button', { name: /Nachricht prüfen/ }).click()
    await question.locator('textarea[readonly]').waitFor()
    await expect(question.locator('textarea')).toHaveValue(/Unterlagen/)
    await question.locator('.workflow-actions button').last().click()
    await expect(donor.locator('main h1')).toContainText('Spendenbescheinigung 2023')
    const threadURL = donor.url()
    await donor.goto(archive)
    await donor.getByRole('link', { name: /Anfrage offen/ }).click()
    await expect(donor).toHaveURL(threadURL)
    await donor.goto(archive)
    await donor.getByText(/Fehlt ein Jahr/).click()
    await donor.locator('input[name=year]').fill('2023')
    await donor.getByRole('button', { name: /Weiter/ }).click()
    await expect(donor).toHaveURL(threadURL)
    await donor.goto(archive)
    await donor.getByText(/Fehlt ein Jahr/).click()
    await donor.locator('input[name=year]').fill('2020')
    await donor.getByRole('button', { name: /Weiter/ }).click()
    await expect(question.locator('textarea')).toHaveValue(/2020/)
    const inboxPage = await page.context().newPage()
    await inboxPage.goto('/de/admin')
    await inboxPage
      .getByRole('link', { name: /Spendenbescheinigung · 2023/ })
      .first()
      .click()
    await inboxPage.getByRole('link', { name: /Bescheinigungen dieser Person/ }).click()
    await expect(inboxPage).toHaveURL(new RegExp(user.id + '#jahr-2023'))
    await expect(inboxPage.locator('#jahr-2023')).toContainText('Noch nicht ausgestellt')
    await inboxPage.close()
    expect(await records()).toHaveLength(0)
    await donor.goto(archive)
    await review.locator('[name=approve]').check()
    await review.getByRole('button', { name: 'Freigeben und per E-Mail senden' }).click()
    await expect(page.getByText('Für den Versand vorgemerkt.')).toBeVisible()
    execFileSync('pnpm', ['worker', '--drain'], { stdio: 'pipe' })
    expect(Array.from(await records())).toEqual([{ state: 'accepted' }])
    const statement = await (
      await fetch('http://127.0.0.1:58025/api/v1/message/' + (await find()))
    ).json()
    expect(statement.HTML).toContain('/mein-bereich/bescheinigungen')
    expect(statement.HTML).toContain('CHF 44.50')
    expect(statement.Attachments).toContainEqual(
      expect.objectContaining({ FileName: 'KatzenHerz-Spendenbescheinigung-2023.pdf' }),
    )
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
    const newEmail = crypto.randomUUID() + '@example.test'
    await login(unrelated, newEmail)
    await expect(unrelated).toHaveURL(/mein-bereich$/)
    expect((await unrelated.request.get(pdf)).status()).toBe(404)
    await test.step('Kai assigns a private PDF to a member without online donations', async () => {
      await page.goto('/de/admin')
      const { PDFDocument } = await import('pdf-lib')
      const document = await PDFDocument.create()
      document.addPage().drawText('Bescheinigung 2019')
      const buffer = Buffer.from(await document.save())
      await page.locator('.launcher').click()
      const panel = page.locator('#assistant')
      const field = panel.getByLabel('Aufgabe', { exact: true })
      await field.fill('Spendenbescheinigung hochladen')
      await field.press('Enter')
      await panel.getByLabel('Account suchen').fill(newEmail)
      await panel
        .getByRole('button', { name: /Auswählen/ })
        .filter({ hasText: newEmail })
        .click()
      await panel.getByRole('button', { name: 'Account wechseln' }).click()
      await panel.getByLabel('Account suchen').fill(email)
      await panel
        .getByRole('button', { name: /Auswählen/ })
        .filter({ hasText: email })
        .click()
      await expect(panel.locator('.recipient')).toContainText(email)
      await panel.getByRole('button', { name: 'Account wechseln' }).click()
      await panel.getByLabel('Account suchen').fill(newEmail)
      await panel
        .getByRole('button', { name: /Auswählen/ })
        .filter({ hasText: newEmail })
        .click()
      await panel.locator('[name=pdf]').setInputFiles({
        name: 'invalid.pdf',
        mimeType: 'application/pdf',
        buffer: Buffer.from('invalid'),
      })
      await panel.locator('[name=confirmed]').check()
      await panel.getByText('Im Mitgliederbereich bereitstellen', { exact: true }).click()
      await expect(panel).toContainText('Bitte wähle ein gültiges PDF')
      await panel.getByLabel('Spendenjahr', { exact: true }).fill('2019')
      for (const width of [390, 820, 1440]) {
        await page.setViewportSize({ width, height: 900 })
        await expect(panel.locator('.recipient')).toContainText(newEmail)
        expect(await panel.evaluate((n) => n.scrollWidth - n.clientWidth)).toBeLessThan(3)
      }
      await panel
        .locator('[name=pdf]')
        .setInputFiles({ name: 'certificate.pdf', mimeType: 'application/pdf', buffer })
      await panel.locator('[name=confirmed]').check()
      await panel.getByText('Im Mitgliederbereich bereitstellen', { exact: true }).click()
      await expect(panel).toContainText(
        'Die Bescheinigung für 2019 ist im Mitgliederbereich verfügbar.',
      )
      await unrelated.goto('/de/mein-bereich/bescheinigungen')
      const link = unrelated.getByRole('link', { name: 'PDF herunterladen 2019' })
      await expect(link).toBeVisible()
      const href = (await link.getAttribute('href'))!
      const file = await unrelated.request.get(href)
      expect(file.status()).toBe(200)
      expect(file.headers()['cache-control']).toContain('no-store')
      expect((await file.body()).equals(buffer)).toBe(true)
      expect((await unrelated.request.get(href.replace('2019', '2020'))).status()).toBe(404)
      expect((await donor.request.get(href)).status()).toBe(404)
      await panel.getByLabel('Spendenjahr', { exact: true }).fill('2019')
      await panel.locator('[name=confirmed]').check()
      await panel.getByText('Upload entfernen', { exact: true }).click()
      await expect(panel).toContainText('Die hochgeladene Bescheinigung für 2019 wurde entfernt.')
      expect((await unrelated.request.get(href)).status()).toBe(404)
      await unrelated.reload()
      await expect(link).toHaveCount(0)
    })
    await unrelated.close()
  } finally {
    await sql.end()
    await donor.close()
  }
})
