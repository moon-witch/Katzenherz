import { inspectLayout } from './journeys/responsive'
import { onlyReminder, queueReminder, verifySuppression } from './journeys/renewals'
import postgres from 'postgres'
import { test, expect, type Page, type TestInfo } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { login } from './login'

const cat = '00000000-0000-4000-8000-000000000010'
function provider(id: string, state: string) {
  if (!process.env.DATABASE_URL?.match(/\/kh_test_[a-f0-9]{32}$/)) throw Error('Use pnpm e2e')
  execFileSync('pnpm', ['provider', id, state], { stdio: 'pipe' })
}
// SvelteKit renders the new entries before WebKit commits the fragment jump.
// A reload or a second navigation during that jump can cancel the document load.
async function followTimelineLink(page: Page, selector: string) {
  const link = page.locator(selector)
  const destination = new URL((await link.getAttribute('href'))!, page.url())
  await link.click()
  await page.waitForURL(destination.href)
  await expect(page.locator(destination.hash)).toBeInViewport()
  await page.evaluate(async () => {
    await document.fonts.ready
    let unchanged = 0
    while (unchanged < 3) {
      const y = window.scrollY
      await new Promise(requestAnimationFrame)
      unchanged = window.scrollY === y ? unchanged + 1 : 0
    }
  })
}

test('D3 D4 checkout, owner-only pending return and independent cancellation', async ({
  browser,
  page,
  browserName,
}, info) => {
  test.setTimeout(110000)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/de/katzen/' + cat)
  await page.locator('html[data-hydrated=true]').waitFor()
  await page.getByText('Patenschaft übernehmen').click()
  await expect(page.locator('.steps [aria-current=step]')).toContainText('Monatsbeitrag')
  await page.locator('#donation button').click()
  await expect(page.locator('.steps [aria-current=step]')).toContainText('Zahlung')
  const email = crypto.randomUUID() + '@example.test'
  await login(page, email)
  await expect(page).toHaveURL(new RegExp('/de/patenschaft/' + cat + '[?].*monthly=15'))
  await expect(page.locator('.steps [aria-current=step]')).toContainText('Zahlung')
  await expect(page.getByRole('heading', { name: '15,00 CHF pro Monat' })).toBeVisible()
  await inspectLayout(page, 'checkout')
  for (const width of [1440, 320, 768, 1024, 390]) {
    await page.setViewportSize({ width, height: width === 1440 ? 960 : 844 })
    await page.evaluate(() => document.fonts.ready)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    if ([390, 1440].includes(width))
      await page.screenshot({ path: info.outputPath('checkout' + width + '.png') })
  }
  const method = browserName === 'chromium' ? 'PayPal' : 'TWINT'
  const origin = new URL(page.url()).origin
  for (const value of ['14.99', '15.001']) {
    const response = await page.request.post(page.url(), {
      headers: { Origin: origin, Accept: 'text/html' },
      form: { currency: 'CHF', method, consent: 'yes', key: crypto.randomUUID(), monthly: value },
    })
    expect(response.status()).toBe(400)
  }
  await page.getByLabel(method).check()
  await page.locator('[name=consent]').check()
  await page.getByText('Weiter →').click()
  await expect(page.getByText('Bestätigung ausstehend')).toBeVisible()
  const url = page.url()
  await inspectLayout(page, 'receipt')
  const id = await page.locator('code').innerText()
  await page.goto(url + '?status=paid')
  await expect(page.getByText('Bestätigung ausstehend')).toBeVisible()
  const outsider = await browser.newPage()
  expect((await outsider.request.get(url)).status()).toBe(404)
  provider(id, 'paid')
  await page.reload()
  await expect(page.getByText('Zahlung bestätigt')).toBeVisible()
  await page.goto('/de/mein-bereich/zahlungen')
  await expect(page.locator('.plan')).toContainText('Luna')
  const sql = postgres(process.env.DATABASE_URL!)
  try {
    await test.step('S1 timeline and dashboard pagination', async () => {
      const dashboard = '/de/mein-bereich'
      const timeline = dashboard + '/katzen/' + cat
      await page.goto(timeline)
      await expect(page.locator('#updates article')).toHaveCount(0)
      const [order] = await sql`select payer from payment_orders where id=${id}`
      const author = '00000000-0000-4000-8000-000000000001'
      const batch =
        await sql`insert into supporter_updates(animal,author,recipient,content,published)
      select ${cat},${author},${order.payer},jsonb_build_object('story','Beitrag '||n,'translations','{}'::jsonb),now()-interval '1 minute'
      from generate_series(1,12) n returning id,content`
      const [hidden] =
        await sql`insert into supporter_updates(animal,author,recipient,content,published)
      values(${cat},${author},${author},'{"story":"Geheim","translations":{}}',now()) returning id`
      const stories = Array.from(batch)
        .sort((a, b) => b.id.localeCompare(a.id))
        .map((row) => row.content.story)
      const entries = page.locator('#updates article .text p:last-child')
      for (const path of [timeline, dashboard]) {
        await page.goto(path)
        if (path === dashboard) await expect(page.locator('#updates')).toHaveCount(0)
        else await expect(entries).toHaveText(stories.slice(0, 5))
        await expect(page.getByText('Geheim')).toHaveCount(0)
        await expect(page.locator('[rel=prev]')).toHaveCount(0)
        expect((await page.request.get(path + '?older=' + hidden.id)).status()).toBe(404)
        expect((await page.request.get(path + '?older=bad')).status()).toBe(400)
        expect(
          (await page.request.get(path + '?newer=' + hidden.id + '&older=' + hidden.id)).status(),
        ).toBe(400)
        if (path === dashboard) continue
        if (path === timeline) {
          await sql`insert into supporter_updates(animal,author,recipient,content,published)
      values(${cat},${author},${order.payer},'{"story":"Neuer Beitrag","translations":{}}',now())`
        }
        await followTimelineLink(page, '[rel=next]')
        await expect(entries).toHaveText(stories.slice(5, 10))
        await page.reload()
        await expect(entries).toHaveText(stories.slice(5, 10))
        await followTimelineLink(page, '[rel=next]')
        await expect(entries).toHaveText(stories.slice(10))
        await expect(page.locator('[rel=next]')).toHaveCount(0)
        await followTimelineLink(page, '[rel=prev]')
        await expect(entries).toHaveText(stories.slice(5, 10))
        await followTimelineLink(page, '[rel=prev]')
        await expect(entries).toHaveText(stories.slice(0, 5))
        if (path === timeline) {
          stories.unshift('Neuer Beitrag')
          await page.goto(timeline.replace('/de/', '/el/'))
          await followTimelineLink(page, '[rel=next]')
          await expect(entries).toHaveText(stories.slice(5, 10))
          await page.setViewportSize({ width: 320, height: 844 })
          expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
        }
      }
      await page.goto('/de/mein-bereich/zahlungen')
    })
    await test.step('D4 advance notice arrives once and links to billing', async () => {
      const [plan] =
        await sql`update mandates set due=now()+interval '12 hours' where contract=${id} returning due`
      const drain = (hours: string) =>
        execFileSync('pnpm', ['worker', '--drain'], {
          env: { ...process.env, ORIGIN: origin, KH_RENEWAL_LEAD_HOURS: hours },
        })
      drain('6')
      expect(await sql`select from notices where target=${id} and purpose='renewal'`).toHaveLength(
        0,
      )
      drain('24')
      drain('24')
      expect(
        await sql`select from notices where target=${id} and purpose='renewal' and state='accepted'`,
      ).toHaveLength(1)
      const body = await onlyReminder(email, id)
      expect(body).toMatch(/15,00\s*CHF/)
      expect(body).toContain(method + ' · #' + id.slice(-8))
      expect(body).toContain(
        new Intl.DateTimeFormat('de', {
          dateStyle: 'long',
          timeStyle: 'short',
          timeZone: 'Europe/Zurich',
        }).format(new Date(plan.due)),
      )
      expect(body).not.toContain(id)
      const link = body.match(/https?:\/\/\S+/)![0]
      expect(link).toBe(origin + '/de/mein-bereich/zahlungen')
      await outsider.goto(link)
      await expect(outsider).toHaveURL(/anmelden\?next=zahlungen$/)
      await page.goto(link)
      await expect(page.locator('.plan')).toContainText(id.slice(-8))
    })
    await sql`update mandates set anchor=now()-interval '1 month 2 days',due=now()-interval '1 day' where contract=${id}`
    provider(id, 'failed')
    for (let i = 0; i < 2; i++)
      execFileSync('pnpm', ['worker', '--drain'], { env: { ...process.env, ORIGIN: origin } })
    expect(
      await sql`select from overdue_notices where contract=${id} and cancel_at-sent_at=interval '336 hours'`,
    ).toHaveLength(1)
    const overdue = await onlyReminder(email, id, 'Zahlung prüfen')
    expect(overdue).toContain('14 Tagen')
    await page.reload()
    await expect(page.locator('.member .reminder')).toHaveAttribute(
      'href',
      '/de/mein-bereich/zahlungen/' + id,
    )
    await expect(page.getByText(/Ohne Zahlung endet/)).toBeVisible()
    await page.locator('.member .reminder').click()
    await expect(page.getByText(/Jetzt bezahlen und Patenschaft/)).toHaveCount(0)
    await expect(page.getByRole('link', { name: /Dem Team schreiben/ })).toBeVisible()
    await expect(page.getByText(/Zugang zu neuen Beiträgen bis/)).toBeVisible()
    await expect(page.getByText(/Die bisherigen Nachrichten/)).toBeVisible()
    await inspectLayout(page, 'recovery')
    for (const width of [1440, 320, 768, 1024, 390]) {
      await page.setViewportSize({ width, height: width === 1440 ? 960 : 844 })
      await page.evaluate(() => document.fonts.ready)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      if ([390, 1440].includes(width))
        await page.screenshot({ path: info.outputPath('retry' + width + '.png') })
    }
    const recoveryDocument = await page.evaluate(() => performance.timeOrigin)
    await page.locator('form button').click()
    await expect(page.getByRole('status')).toContainText('Bestätigung ausstehend')
    provider(id, 'timeout')
    await page.locator('form button').click()
    await expect(page.getByRole('heading', { name: /Zahlung bestätigt/ })).toBeVisible()
    await expect(page.locator('.member .reminder')).toHaveCount(0)
    expect(await sql`select from ledger where intent=${id} and accepted`).toHaveLength(2)
    const queued = await queueReminder(sql, id)
    await page
      .getByRole('link', { name: 'Spendenübersicht', exact: true })
      .and(page.locator('.back-link'))
      .click()
    await expect(page).toHaveURL(/zahlungen$/)
    expect(await page.evaluate(() => performance.timeOrigin)).toBe(recoveryDocument)
    // WebKit can otherwise replay the recovery POST when refreshing billing.
    const refreshed = await page.reload()
    expect(refreshed?.request().method()).toBe('GET')
    expect(refreshed?.status()).toBe(200)
    await page.locator('html[data-hydrated=true]').waitFor()
    await page.locator('[data-contract="' + id + '"] .controls > summary').click()
    await page.getByText('Patenschaft kündigen').click()
    await page.getByText('Kündigung bestätigen').click()
    await expect(page.getByText(/Kündigung angefragt/)).toBeVisible()
    await verifySuppression(sql, queued.id)
    execFileSync('pnpm', ['worker', '--drain'])
    await verifySuppression(sql, queued.id)
    await onlyReminder(email, id)
  } finally {
    await sql.end()
  }
  await page.reload()
  await expect(page.getByText(/Gekündigt/)).toBeVisible()
  await expect(page.getByText(/Vom Anbieter bestätigt/)).toHaveCount(0)
  await test.step('S4 signed donation and period totals', async () => {
    const path = '/de/mein-bereich/zahlungen'
    await outsider.goto(path)
    await expect(outsider).toHaveURL(/anmelden\?next=zahlungen$/)
    await page.goto('/de/spenden')
    await page.locator('#donation .general').click()
    await expect(page.getByText(/einmal im Jahr eine Spendenbescheinigung/)).toBeVisible()
    await expect(page.getByText(/Diese Spende/)).toBeVisible()
    await page.locator('[name=amount]').fill('8,25')
    await page.getByLabel(method).check()
    await page.getByText('Weiter →').click()
    await page.locator('#donation form button').click()
    const donation = await page.locator('code').innerText()
    await page.goto('/de/mein-bereich')
    await page.locator('.impact').click()
    await expect(page).toHaveURL(origin + path + '?period=all')
    await page.getByText('Dieser Monat', { exact: true }).click()
    await expect(page).toHaveURL(origin + path + '?month=1')
    await page.getByText('Gesamtzeitraum', { exact: true }).click()
    const rows = page.locator('.record')
    await expect(rows).toHaveCount(2)
    provider(donation, 'paid')
    await page.reload()
    await expect(rows).toHaveCount(3)
    await expect(page.locator('.summary strong')).toContainText('38,25')
    provider(donation, 'refund')
    await page.reload()
    await expect(rows).toHaveCount(4)
    await expect(page.locator('.summary strong')).toContainText('30,00')
    for (const width of [1440, 320, 768, 1024, 390]) {
      await page.setViewportSize({ width, height: width === 1440 ? 960 : 844 })
      await page.evaluate(() => document.fonts.ready)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      if ([390, 1440].includes(width))
        await page.screenshot({ path: info.outputPath('impact' + width + '.png') })
    }
    for (const key of ['from', 'to']) await page.locator('[name=' + key + ']').fill('2010-01-01')
    await page.getByText('Anzeigen', { exact: true }).click()
    await expect(page.getByText(/keine bestätigten/)).toBeVisible()
    expect((await page.request.get(path + '?from=2025-02-29&to=2025-03-01')).status()).toBe(400)
  })
  await test.step('G1 G2 G3 one-time gift, replacement and recipient-only access', () =>
    giftJourney(page, outsider, method, info))
  await outsider.close()
})
test('D5 D6 guest campaign settlement and refund', async ({ page, browser }) => {
  await page.goto('/de/spenden')
  await page.goto('/de/aktionen/winter')
  await expect(page).toHaveURL(/aktionen\/winter$/)
  const email = crypto.randomUUID() + '@example.test'
  await page.locator('[name=receiptEmail]').fill(email)
  await page.locator('[name=amount]').fill('8,25')
  await page.getByLabel('TWINT').check()
  await page.getByText('Weiter →').click()
  await page.locator('#donation form button').click()
  await expect(page.getByText('Bestätigung ausstehend')).toBeVisible()
  await expect(page.getByText(/Bestätigung deiner einmaligen Spende/)).toHaveCount(0)
  await inspectLayout(page, 'donation-receipt')
  const id = await page.locator('code').innerText()
  const outsider = await browser.newPage()
  expect((await outsider.request.get(page.url())).status()).toBe(404)
  await outsider.goto('/de/aktionen/winter')
  await expect(outsider.locator('progress')).toHaveAttribute('value', '0')
  provider(id, 'paid')
  await outsider.reload()
  await expect(outsider.locator('progress')).toHaveAttribute('value', '825')
  expect(await outsider.content()).not.toContain(id)
  await page.reload()
  await expect(page.getByText('Zahlung bestätigt')).toBeVisible()
  execFileSync('pnpm', ['worker', '--drain'])
  await expect(page.getByText(/Bestätigung deiner einmaligen Spende/)).toBeVisible()
  await expect(page.getByText(/einmal im Jahr eine Spendenbescheinigung/)).toBeVisible()
  const receipts = await (
    await fetch('http://127.0.0.1:58025/api/v1/search?query=' + encodeURIComponent('to:' + email))
  ).json()
  expect(receipts.messages).toHaveLength(1)
  expect(receipts.messages[0].Subject).toContain('Zahlung bestätigt')
  const confirmation = await (
    await fetch('http://127.0.0.1:58025/api/v1/message/' + receipts.messages[0].ID)
  ).json()
  expect(confirmation.HTML).toContain('Spendenbescheinigung')
  expect(confirmation.HTML).toContain('#' + id.slice(-8))
  expect(confirmation.HTML).not.toContain('mein-bereich')
  provider(id, 'refund')
  await page.reload()
  await expect(page.getByText('Erstattet')).toBeVisible()
  await page.getByText('Ergebnisse →').click()
  await expect(page.locator('progress')).toHaveAttribute('value', '0')
  await outsider.close()
})
async function giftJourney(buyer: Page, recipient: Page, method: string, info: TestInfo) {
  async function capture(page: Page, name: string) {
    for (const width of [1440, 320, 768, 1024, 390]) {
      await page.setViewportSize({ width, height: width === 1440 ? 960 : 844 })
      await page.evaluate(() => {
        window.scrollTo(0, 0)
        return document.fonts.ready
      })
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        name + ' width ' + width,
      ).toBe(width)
      if ([390, 1440].includes(width))
        await page.screenshot({ path: info.outputPath(name + width + '.png') })
    }
  }
  const animal = '00000000-0000-4000-8000-000000000011'
  const timeline = '/de/mein-bereich/katzen/' + animal
  await recipient.goto('/de/schenken')
  await expect(recipient).toHaveURL(/anmelden\?gift=buy/)
  await buyer.goto('/de/schenken')
  await buyer.locator('html[data-hydrated=true]').waitFor()
  const sections = buyer.locator('form .form-section')
  await expect(sections).toHaveCount(3)
  await expect(buyer.locator('form .form-section[open]')).toHaveCount(0)
  await buyer.locator('form:has([name=sender]) button:not([type=button])').click()
  await expect(buyer.locator('[name=sender]')).toBeFocused()
  await sections.first().locator('summary').click()
  await buyer.locator('.gift-cat .selected').click()
  await buyer.locator('[data-animal="' + animal + '"]').click()
  await buyer.locator('[name=design][value=playful]').check()
  await buyer.locator('[name=sender]').fill('Lea')
  await buyer.locator('[name=recipient]').fill('Μία')
  await buyer.locator('textarea').fill('Für dich und Luna.')
  await sections.nth(1).locator('summary').click()
  await expect(buyer.locator('[name=sender]')).toBeHidden()
  await buyer.locator('[name=method]').selectOption(method)
  await buyer.locator('[name=months]').selectOption({ index: 1 })
  await expect(buyer.locator('[name=rappen]')).toHaveValue('9000')
  await buyer.locator('[name=consent]').check()
  await expect(buyer.locator('[name=animal]')).toHaveValue(animal)
  await capture(buyer, 'gift')
  await buyer.getByText('Weiter →').click()
  await expect(buyer.getByText('Bestätigung ausstehend')).toBeVisible()
  const payment = buyer.url()
  const sql = postgres(process.env.DATABASE_URL!)
  try {
    await sql`insert into supporter_updates(animal,author,content,published)
   values(${animal},'00000000-0000-4000-8000-000000000001','{"story":"Luna aus Patras","translations":{}}',now())`
  } finally {
    await sql.end()
  }
  const id = await buyer.locator('code').innerText()
  provider(id, 'paid')
  await buyer.reload()
  await buyer.getByText('Meine Geschenke →').click()
  await expect(buyer.getByText('Für dich und Luna.')).toBeVisible()
  await expect(buyer.locator('.giftcard')).toHaveAttribute('data-design', 'playful')
  await inspectLayout(buyer, 'gifts')
  await capture(buyer, 'gifts')
  const file = buyer.waitForEvent('download')
  await buyer.getByText('Karte herunterladen').click()
  const downloaded = await file
  expect(downloaded.suggestedFilename()).toBe('KatzenHerz.png')
  await downloaded.saveAs(info.outputPath('certificate.png'))
  const link = buyer.locator('input[readonly]')
  const old = await link.inputValue()
  await buyer.getByText('Einladung ersetzen').click()
  await buyer.locator('dialog.decision').getByText('Abbrechen').click()
  await expect(link).toHaveValue(old)
  await buyer.getByText('Einladung ersetzen').click()
  await buyer.locator('dialog.decision').getByText('Einladung ersetzen').click()
  await expect.poll(async () => (await link.inputValue()) !== old).toBe(true)
  const fresh = await link.inputValue()
  const opened = recipient.waitForResponse(
    (r) => r.request().method() === 'POST' && r.url().endsWith('?/open'),
  )
  await recipient.goto(old)
  await opened
  await recipient.waitForURL((u) => !u.hash && u.pathname.includes('/einladung/'))
  await expect(recipient.locator('main')).toContainText('nicht verfügbar')
  await recipient.goto('/de')
  await recipient.goto(fresh)
  await expect(recipient.locator('main')).toContainText('Für dich und Luna.')
  await expect(recipient.locator('.giftcard')).toHaveAttribute('data-design', 'playful')
  await inspectLayout(recipient, 'claim')
  await capture(recipient, 'claim')
  await recipient.locator('main a.action').click()
  await login(recipient, crypto.randomUUID() + '@example.test')
  await expect(recipient.getByText('Geschenk annehmen →')).toBeVisible()
  expect((await recipient.request.get(timeline)).status()).toBe(404)
  await recipient.locator('html[data-hydrated=true]').waitFor()
  await recipient.getByText('Geschenk annehmen →').click()
  await expect(recipient).toHaveURL(/\/mein-bereich\/patenschaften$/)
  await expect(recipient.getByText(/Geschenkpatenschaft/)).toBeVisible()
  await expect(recipient.locator('main')).not.toContainText('CHF 90')
  expect((await recipient.request.get(payment)).status()).toBe(404)
  const timelineResponse = await recipient.goto(timeline)
  expect(timelineResponse?.status()).toBe(200)
  await expect(recipient).toHaveURL(new URL(timeline, payment).href)
  await expect(recipient.getByText('Luna aus Patras').first()).toBeVisible()
  await recipient.getByText('Neue Nachricht senden').click()
  await recipient.locator('textarea').fill('Wie geht es Luna?')
  await recipient.getByText('Privat senden →').click()
  await expect(recipient.getByText('Wie geht es Luna?')).toBeVisible()
  await recipient.locator('.note .plain').first().click()
  await recipient.locator('.note textarea').fill('Wie geht es Luna heute?')
  const target = await recipient.locator('input[name=edit]').inputValue()
  await recipient.getByRole('button', { name: 'Speichern', exact: true }).click()
  await expect(recipient.locator('.note p').first()).toHaveText('Wie geht es Luna heute?')
  await recipient.locator('.note summary').click()
  await expect(recipient.locator('.note details p')).toHaveText('Wie geht es Luna?')
  const change = {
    form: { edit: target, original: 'Wie geht es Luna?', message: 'Konflikt' },
    headers: { Origin: new URL(recipient.url()).origin, Accept: 'application/json' },
  }
  expect(await (await recipient.request.post(timeline, change)).json()).toMatchObject({
    type: 'failure',
    status: 409,
  })
  expect(
    await (
      await buyer.request.post(timeline, {
        ...change,
        form: { ...change.form, original: 'Wie geht es Luna heute?' },
      })
    ).json(),
  ).toMatchObject({ type: 'failure', status: 409 })
  await recipient.locator('#updates nav a').nth(2).click()
  await expect(recipient.locator('.note')).toHaveCount(0)
  await recipient.locator('#updates nav a').nth(1).click()
  await expect(recipient.locator('.note')).toBeVisible()
  expect((await buyer.request.get(recipient.url())).status()).toBe(404)
  expect((await buyer.request.get(timeline)).status()).toBe(404)
  await buyer.reload()
  await expect(buyer.getByText('Eingelöst')).toBeVisible()
  await expect(link).toHaveCount(0)
  const replay = recipient.waitForResponse(
    (r) => r.request().method() === 'POST' && r.url().endsWith('?/open'),
  )
  const redirected = recipient.waitForResponse(
    (r) => r.request().redirectedFrom()?.url().endsWith('?/open') === true,
  )
  await recipient.goto(fresh)
  await replay
  await redirected
  await recipient.waitForLoadState('networkidle')
  await expect(recipient.locator('main')).toContainText('nicht verfügbar')
  await test.step('S5 two Lunas, combined access and expiry', () =>
    mixed(recipient, buyer, animal, id, method, capture))
}

async function mixed(
  page: Page,
  buyer: Page,
  animal: string,
  gift: string,
  method: string,
  capture: (page: Page, name: string) => Promise<void>,
) {
  const base = '/de/mein-bereich',
    timeline = base + '/katzen/' + animal
  const sql = postgres(process.env.DATABASE_URL!)
  async function sponsor(animal: string) {
    await page.goto('/de/patenschaft/' + animal)
    await page.getByLabel(method).check()
    await page.locator('[name=consent]').check()
    await page.getByText('Weiter →').click()
    const id = await page.locator('code').innerText()
    provider(id, 'paid')
    return id
  }
  try {
    const other = await sponsor(cat)
    const month = await sponsor(animal)
    const [latest] =
      await sql`select id from supporter_updates where animal=${animal} and recipient is null order by published desc limit 1`
    const rows = await sql`insert into supporter_updates(animal,author,content,published)
 select ${animal},'00000000-0000-4000-8000-000000000001',jsonb_build_object('story',title,'translations','{}'::jsonb),day::timestamptz
 from (values ('Vor dem Geschenk','2020-12-31T22:59Z'),('Im Geschenk','2020-12-31T23:00Z'),('In der Lücke','2021-06-30T22:00Z'),('Im Monatsabo','2021-08-01T00:00Z')) as fixture(title,day)
 where not exists(select from supporter_updates where animal=${animal} and content->>'story'=title) returning id`
    expect([0, 4]).toContain(rows.length)
    await page.goto(base)
    await expect(page.locator('.animals')).toHaveCount(0)
    await page.goto(base + '?cat=' + cat)
    await expect(page.locator('#updates')).toHaveCount(0)
    expect((await page.request.get(base + '?cat=' + cat + '&older=' + latest.id)).status()).toBe(
      404,
    )
    expect((await page.request.get(base + '?cat=' + cat + '&older=' + latest.id)).status()).toBe(
      404,
    )
    expect((await page.request.get(base + '?cat=' + crypto.randomUUID())).status()).toBe(404)
    expect((await page.request.get(base + '?cat=' + cat + '&cat=' + animal)).status()).toBe(400)
    await page.goto(base + '?cat=' + animal)
    await expect(page.locator('#updates')).toHaveCount(0)
    await capture(page, 'dashboardMulti')
    await page.goto(base + '/patenschaften')
    await expect(page.locator('.animals a')).toHaveCount(2)
    await sql`update coverage set starts='2021-08-01',ends='2021-09-01' where contract=${month}`
    await page.goto(base + '/patenschaften')
    await expect(page.locator('.animals a')).toHaveCount(2)
    await expect(page.locator('.animals a[href="' + timeline + '"]')).toContainText('Pate seit')
    const direct = base + '/nachrichten/' + latest.id
    expect((await page.request.get(direct)).status()).toBe(200)
    const billing = base + '/zahlungen'
    const headers = { Origin: new URL(page.url()).origin, Accept: 'text/html' }
    expect(
      (
        await buyer.request.post(billing, { headers, form: { contract: month, confirm: 'revoke' } })
      ).status(),
    ).toBe(404)
    expect(
      (await page.request.post(billing, { headers, form: { contract: month } })).status(),
    ).toBe(400)
    const row = page.locator('[data-contract="' + month + '"]')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/el/mein-bereich/zahlungen')
    await page.bringToFront()
    await page.locator('html[data-hydrated=true]').waitFor()
    await row.locator('.controls > summary').click()
    const summary = row.getByText('Ανάκληση εξουσιοδότησης χρέωσης', { exact: true })
    await summary.focus()
    await expect(summary).toBeFocused()
    await summary.press('Enter')
    await expect(page.locator('dialog.decision').getByText('Επιβεβαίωση ανάκλησης')).toBeVisible()
    await capture(page, 'revokeGreek')
    const stopped = await queueReminder(sql, month)
    const active = await queueReminder(sql, other)
    await page.goto(billing)
    await row.locator('.controls > summary').click()
    await row.getByText('Einzug widerrufen', { exact: true }).click()
    await page.locator('dialog.decision').getByText('Widerruf bestätigen').click()
    await expect(row).toContainText('Widerruf angefragt')
    await verifySuppression(sql, stopped.id)
    execFileSync('pnpm', ['worker', '--drain'])
    await verifySuppression(sql, stopped.id)
    expect(await sql`select from notices where id=${active.id} and state='accepted'`).toHaveLength(
      1,
    )
    await onlyReminder(active.email, other)
    await page.reload()
    await expect(row).toContainText('Einzug widerrufen und bestätigt')
    await expect(row.locator('details')).toHaveCount(0)
    await expect(page.locator('[data-contract="' + other + '"]')).toContainText('Aktiv')
    await capture(page, 'revoked')
    for (const path of ['/de/beitrag/' + month, billing + '/' + month]) {
      await page.goto(path)
      await expect(page.locator('main')).toContainText('Einzug widerrufen und bestätigt')
      await expect(page.locator('main')).toContainText('01.09.2021')
    }
    expect((await page.request.get(direct)).status()).toBe(200)
    await page.goto(base + '/patenschaften')
    await sql`update gifts set "startDay"='2021-01-01',"endDay"='2021-07-01',claimed='2021-01-03' where contract=${gift}`
    await page.reload()
    await expect(page.getByText('Abgelaufen', { exact: true })).toBeVisible()
    await expect(page.locator('.animals a[href="' + timeline + '"]')).toContainText(
      'Ehemaliger Pate vom',
    )
    await capture(page, 'overlap')
    await page.locator('.animals a[href="' + timeline + '"]').click()
    await expect(page.locator('#updates article')).toHaveCount(2)
    for (const text of ['Im Geschenk', 'Im Monatsabo'])
      await expect(page.getByText(text)).toBeVisible()
    await expect(page.getByText('Neue Nachricht senden', { exact: true })).toHaveCount(0)
    for (const path of [direct, timeline + '?older=' + latest.id, base + '?older=' + latest.id])
      expect((await page.request.get(path)).status()).toBe(404)
    for (const path of [base, timeline])
      expect(await (await page.request.get(path)).text()).not.toMatch(
        /Vor dem Geschenk|In der Lücke|Luna aus Patras/,
      )
    await page.goto(base + '/fragen')
    await expect(page.locator('textarea')).not.toBeVisible()
    await followTimelineLink(page, 'a[href^="' + timeline + '?thread="]')
    await expect(page.getByText('Wie geht es Luna heute?')).toBeVisible()
    await page.goto(base + '/katzen/' + cat)
    await expect(page.getByText('Neue Nachricht senden', { exact: true })).toBeVisible()
  } finally {
    await sql.end()
  }
}

test('S4 closed campaign remains readable without checkout', async ({ page }) => {
  if (!process.env.DATABASE_URL?.match(/\/kh_test_[a-f0-9]{32}$/)) throw Error('Use pnpm e2e')
  const sql = postgres(process.env.DATABASE_URL)
  const slug = crypto.randomUUID()
  try {
    await sql`insert into campaigns(slug,title,purpose,target,closes,open) values(${slug},'Aktion','Test',10000,now()-interval '1 day',true)`
    await page.goto('/el/helfen#aktionen')
    await page.locator('a[href="/el/aktionen/' + slug + '"]').click()
    await expect(page.getByText('Έκλεισε', { exact: true })).toBeVisible()
    await expect(page.locator('header nav .give')).toHaveAttribute('href', '/el/helfen#hilfe')
    await expect(page.locator('#donation a[href="/el/spenden?donation=verein"]')).toHaveCount(0)
    await expect(page.locator('.campaigns-back')).toHaveAttribute('href', '/el/helfen#aktionen')
    await expect(page.locator('form')).toHaveCount(0)
    expect(
      (
        await page.request.post(page.url(), {
          headers: { Origin: new URL(page.url()).origin, Accept: 'text/html' },
          form: { currency: 'CHF', method: 'TWINT', key: crypto.randomUUID(), amount: '10' },
        })
      ).status(),
    ).toBe(400)
    expect(
      await sql`select from payment_orders o join campaigns c on c.id=o.campaign where c.slug=${slug}`,
    ).toHaveLength(0)
  } finally {
    await sql.end()
  }
})
