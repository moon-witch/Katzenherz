import postgres from 'postgres'
import { expect, test } from '@playwright/test'
import { login, advanceLoginWindow } from './login'
import { inspectLayout } from './journeys/responsive'

test('Member tabs keep their place and link to account tasks', async ({ page }) => {
  test.setTimeout(75000)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/de/anmelden')
  await login(page, crypto.randomUUID() + '@example.test')
  const base = '/de/mein-bereich'
  await expect(page).toHaveURL(new RegExp(base + '$'))
  const tabs = page.locator('.member-tabs')
  const top = (await tabs.boundingBox())!.y
  const visit = async (path: string) => {
    const link = page.locator('.member a[href="' + base + path + '"]').first()
    await link.click()
    await expect(page).toHaveURL(new RegExp(base + path.replace('?', '\\?') + '$'))
    await expect(tabs.locator('[aria-current]')).toHaveCount(1)
    await expect(page.locator('main h1')).toBeVisible()
    await expect.poll(async () => Math.abs((await tabs.boundingBox())!.y - top)).toBeLessThan(2)
    await inspectLayout(page, 'member' + (path.slice(1) || 'Home'))
  }
  await inspectLayout(page, 'memberHome')
  await visit('/patenschaften')
  await expect(page.locator('main a[href="/de/patenschaft"]')).toBeVisible()
  await visit('/fragen')
  await expect(page.locator('.member a[href$=benachrichtigungen]')).toHaveCount(0)
  await visit('/konto')
  await expect(page.locator('.archive-link')).toHaveCount(0)
  expect(await page.locator('.settings').evaluate((el) => el.clientWidth)).toBe(
    await page.locator('.member-columns').evaluate((el) => el.clientWidth),
  )
  const sections = page.locator('form.paper .form-section')
  await expect(sections).toHaveCount(2)
  await expect(page.locator('form.paper .form-section[open]')).toHaveCount(0)
  await sections.last().locator('summary').press('Enter')
  await page.locator('[name=personal]').uncheck()
  await page.locator('[name=emailLanguage]').selectOption('el')
  await page.locator('main form.paper button').click()
  await expect(page.getByRole('status')).toContainText('Gespeichert')
  await page.reload()
  await expect(page.locator('[name=personal]')).not.toBeChecked()
  await expect(page.locator('[name=emailLanguage]')).toHaveValue('el')
  await expect(page.locator('[name=language]')).toHaveValue('de')
  await page.goto(base + '/konto?notifications=1')
  await page.locator('[name=answers]').uncheck()
  await page.locator('main form.paper button').click()
  await expect(page.getByRole('status')).toBeVisible()
  await page.goto(base + '/konto')
  await expect(page.locator('[name=answers]')).not.toBeChecked()
  await expect(page.locator('[name=personal]')).not.toBeChecked()
  await visit('/zahlungen')
  await expect(page.locator('.archive-link')).toBeInViewport()
  await expect(page.locator('#verlauf')).not.toHaveAttribute('open', '')
  await visit('/bescheinigungen')
  await expect(page.locator('.archive .paper > p')).toBeVisible()
  await expect(page.locator('.archive [download]')).toHaveCount(0)
  expect((await page.request.get('/de/admin', { maxRedirects: 0 })).status()).toBe(403)
  await visit('/konto')
  await sections.first().locator('summary').click()
  await expect(page.locator('[name=displayName]')).toBeVisible()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await visit('')
  await expect(tabs.locator('.tab-marker')).toHaveCount(0)
  await page.locator('.welcome a[href="' + base + '/favoriten"]').click()
  await expect(page).toHaveURL(/mein-bereich\/favoriten$/)
  await expect(tabs).toHaveCount(0)
  await expect(page.locator('header .saved')).toHaveAttribute('aria-current', 'page')
  await inspectLayout(page, 'memberFavorites')
  await page.locator('header a[href="' + base + '"]:visible').click()
  await expect(tabs.locator('a').first()).toHaveAttribute('aria-current', 'page')
  await tabs.locator('a').nth(3).click()
  await page.locator('.logout [name=everywhere]').click()
  await expect(page).toHaveURL(/\/de$/)
  const signedOut = await page.request.get(base, { maxRedirects: 0 })
  expect(signedOut.status()).toBe(303)
  expect(signedOut.headers().location).toContain('/anmelden')
})

test('Only members can change their address and must confirm both inboxes', async ({ page }) => {
  const address = crypto.randomUUID() + '@example.test'
  const next = crypto.randomUUID() + '@example.test'
  const path = '/de/mein-bereich/konto/email'
  await page.goto(path)
  await expect(page).toHaveURL(/anmelden/)
  await login(page, address, 'Herzlich willkommen!')
  await expect(page).toHaveURL(/mein-bereich$/)
  await page.goto('/de/mein-bereich/konto')
  await page.getByText('E-Mail-Adresse ändern').click()
  const form = page.locator('main form.paper')
  await form.locator('[name=newEmail]').fill(next)
  await form.locator('button').click()
  for (const [email, step] of [
    [address, 'current'],
    [next, 'next'],
  ]) {
    await expect(form.locator('[name=step]')).toHaveValue(step)
    const api = 'http://127.0.0.1:58025/api/v1/'
    const mail = await (
      await fetch(api + 'search?query=' + encodeURIComponent('to:' + email))
    ).json()
    const id = mail.messages.find(
      (m: { Subject: string }) => m.Subject === 'E-Mail-Adresse ändern',
    ).ID
    const text = (await (await fetch(api + 'message/' + id)).json()).Text
    const code = text.match(/\d{6}/)[0]
    if (step === 'next') {
      await form.locator('[name=otp]').fill(code === '000000' ? '111111' : '000000')
      await form.locator('button').click()
      await expect(form.getByRole('alert')).toBeVisible()
    }
    await form.locator('[name=otp]').fill(code)
    await form.locator('button').click()
  }
  await expect(page.locator('.member-lead')).toContainText(next)
  await expect(page.getByRole('status')).toContainText('geändert')
  // Clearing cookies on a protected page races the session guard's redirect.
  await page.locator('.logout [name=logout]').click()
  await expect(page).toHaveURL(/\/de$/)
  await page.goto('/de/anmelden')
  await login(page, next, 'Willkommen zurück!')
  await expect(page).toHaveURL(/mein-bereich$/)
})

test.describe('Contact conversations', () => {
  test.beforeEach(async () => {
    // Both engines and the other login journeys share a loopback address.
    const url = process.env.DATABASE_URL!
    if (!/\/kh_test_[a-f0-9]{32}$/.test(url)) throw Error('Use pnpm e2e')
    const sql = postgres(url)
    try {
      await sql`delete from throttle where key like 'ip:%'`
    } finally {
      await sql.end()
    }
  })
  test('Contact messages stay with the signed-in member and support private follow-ups', async ({
    page,
    browser,
  }) => {
    const email = crypto.randomUUID() + '@example.test'
    await page.goto('/de/anmelden')
    await login(page, email)
    await expect(page).toHaveURL('/de/mein-bereich')
    await page.goto('/de/mein-bereich/fragen')
    await page.getByText('Dem Team schreiben').click()
    const modal = page.locator('dialog[open]')
    await expect(modal.locator('[name=email]')).toHaveValue(email)
    await inspectLayout(page, 'memberCompose')
    await modal.locator('[name=message]').fill('Wie kann ich Futter spenden?')
    await modal.getByRole('button', { name: /Schließen|Schliessen/ }).click()
    await page
      .getByRole('dialog', { name: /ungesendete Nachricht/ })
      .getByText('Abbrechen')
      .click()
    await expect(modal.locator('[name=message]')).toHaveValue('Wie kann ich Futter spenden?')
    await modal.getByRole('button', { name: /Nachricht prüfen/ }).click()
    await modal.locator('[name=message][readonly]').waitFor()
    await modal.locator('.workflow-actions button').last().click()
    await expect(page.getByText('Wie kann ich Futter spenden?')).toBeVisible()
    const url = page.url()
    await page.locator('[name=message]').fill('Auch Nassfutter?')
    await page.locator('.finance form button').click()
    await expect(page.getByText('Auch Nassfutter?')).toBeVisible()
    await page.goto('/de/mein-bereich/fragen')
    await expect(page.locator('a[href*="/fragen/kontakt/"]')).toHaveCount(1)
    if (!process.env.DATABASE_URL?.match(/\/kh_test_[a-f0-9]{32}$/)) throw Error('Use pnpm e2e')
    const thread = url.split('/').pop()!
    const sql = postgres(process.env.DATABASE_URL!)
    try {
      for (const answer of ['Erste Antwort', 'Weitere Antwort'])
        await sql`insert into question_messages(id,question,author,answer,body) values(gen_random_uuid(),${thread},'00000000-0000-4000-8000-000000000001',true,${answer})`
      await sql`with extra as (insert into questions(id,asker,"contactTopic",locale) select gen_random_uuid(),asker,5,'de' from questions cross join generate_series(1,5) where id=${thread} returning id,asker)
      insert into question_messages(id,question,author,answer,body) select id,id,asker,false,'Frage' from extra`
    } finally {
      await sql.end()
    }
    await page.reload()
    const badge = page.locator('.member-tabs b')
    await expect(badge).toHaveText('2')
    await inspectLayout(page, 'memberUnread')
    const list = page.locator('.threads').first()
    await expect(list.locator('a')).toHaveCount(6)
    expect(
      await list.evaluate(
        (el) =>
          el.scrollHeight > el.clientHeight &&
          el.clientHeight === 5 * el.children[0].children[0].clientHeight,
      ),
    ).toBe(true)
    await list.locator('.unread').click()
    await expect(page.locator('.answer')).toHaveCount(2)
    await expect(badge).toHaveCount(0)
    await page.reload()
    await expect(badge).toHaveCount(0)
    await expect(page.locator('.thread aside')).toHaveCount(0)
    await inspectLayout(page, 'memberConversation')
    const mine = await page.locator('.speech').first().boundingBox()
    const reply = await page.locator('.answer').first().boundingBox()
    expect(mine!.x).toBeGreaterThan(reply!.x)
    await page.locator('.thread textarea').fill('Eine weitere Frage')
    await expect(page.getByRole('button', { name: 'Danke, erledigt' })).toBeDisabled()
    await page.locator('.member nav a[href$="/zahlungen"]').click()
    await page
      .getByRole('dialog', { name: /ungesendete Nachricht/ })
      .getByText('Abbrechen')
      .click()
    await expect(page.locator('.thread textarea')).toHaveValue('Eine weitere Frage')
    await page.evaluate(() => history.back())
    await page
      .getByRole('dialog', { name: /ungesendete Nachricht/ })
      .getByText('Abbrechen')
      .click()
    await expect(page.locator('.thread textarea')).toHaveValue('Eine weitere Frage')
    await page.locator('.thread textarea').clear()
    await page.getByRole('button', { name: 'Danke, erledigt' }).click()
    await expect(page.locator('.thread [role=status]')).toHaveText('Abgeschlossen')
    await expect(page.locator('.thread textarea')).toHaveCount(0)
    await expect(page.locator('.thread [role=alert]')).toHaveCount(0)
    await page.reload()
    await expect(page.locator('.thread [role=status]')).toHaveText('Abgeschlossen')
    await expect(page.locator('.answer')).toHaveCount(2)
    const other = await browser.newPage()
    await other.goto('/de/anmelden')
    await login(other, crypto.randomUUID() + '@example.test')
    await expect(other).toHaveURL('/de/mein-bereich')
    expect((await other.goto(url))?.status()).toBe(404)
    await other.close()
  })

  test('A signed-out contact needs both the sending browser and a verified login', async ({
    page,
    browser,
  }) => {
    const email = crypto.randomUUID() + '@example.test'
    const account = await browser.newPage()
    await account.goto('/de/anmelden')
    await login(account, email)
    await expect(account).toHaveURL('/de/mein-bereich')
    await page.goto('/de/kontakt')
    await page.locator('[name=name]').fill('Karin')
    await page.locator('[name=email]').fill(email)
    await page.locator('[name=message]').fill('Wann ist der Flohmarkt?')
    await page.locator('[value=preview]').click()
    await page.locator('[value=send]').click()
    await expect(page.locator('main a[href*="next=fragen"]')).toBeVisible()
    await account.goto('/de/mein-bereich/fragen')
    await expect(account.locator('a[href*="/fragen/kontakt/"]')).toHaveCount(0)
    await account.close()
    await advanceLoginWindow(email)
    await page.locator('main a[href*="next=fragen"]').click()
    await login(page, email)
    await expect(page).toHaveURL('/de/mein-bereich/fragen')
    await page.locator('a[href*="/fragen/kontakt/"]').click()
    await expect(page.getByText('Wann ist der Flohmarkt?')).toBeVisible()
  })
})
