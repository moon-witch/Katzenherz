import { inspectLayout } from './journeys/responsive'
import { test, expect } from '@playwright/test'
import { login } from './login'
import { operator, begin, register, verify, device } from './editorLogin'
import postgres from 'postgres'
import { checkout, reconcile } from '../../src/lib/server/payments/payments'

test('weekly visit', async ({ page: e, browser }) => {
  test.setTimeout(80000)
  const errors: string[] = []
  e.on('pageerror', (err) => errors.push(err.message))
  e.setDefaultTimeout(9000)
  await device(e)
  operator('enrol', await begin(e))
  await register(e)
  await verify(e)
  const viewport = { width: 390, height: 844 }
  await e.setViewportSize(viewport)
  const d = await browser.newPage({ viewport, hasTouch: true })
  d.setDefaultTimeout(9000)
  const sql = postgres(process.env.DATABASE_URL!)
  try {
    const email = 'bea-' + crypto.randomUUID().slice(0, 6) + '@example.test'
    d.on('pageerror', (err) => errors.push(err.message))
    await d.goto('/de/anmelden')
    await login(d, email)
    await d.waitForURL('**/mein-bereich')
    const [{ id: person }] = await sql`select id from users where email=${email}`
    const animal = '00000000-0000-4000-8000-000000000011'
    const order = await checkout(sql, person, {
      key: crypto.randomUUID(),
      animal,
      method: 'TWINT',
      rappen: 1500,
      campaign: null,
      locale: 'de',
      consent: true,
    })
    const payment = crypto.randomUUID()
    await sql`insert into local_provider_events(id,reference,intent,method,account,currency,amount,kind,period,occurred)values(${payment},${payment},${order},'TWINT','kh-local','CHF',1500,'paid',0,now())`
    expect(await reconcile(sql, payment)).toBe('paid')
    await sql`update coverage set starts=now()-interval '41 days' where contract=${order}`
    const admin = '/de/admin',
      base = '/de/mein-bereich'
    const fits = async (p: typeof e) => {
      for (const width of [390, 768, 1440]) {
        await p.setViewportSize({ width, height: 900 })
        await p.evaluate(() => document.fonts.ready)
        await expect.poll(() => p.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      }
      await p.setViewportSize(viewport)
    }
    await e.goto(admin)
    await expect(e.locator('main')).toContainText('Paten-Updates')
    const planner = e.locator('main a.line[href*="wochenplan"]')
    await expect(planner).toHaveCount(1)
    await expect(planner).toContainText('Luna · Patras wartet seit 41 Tagen')
    await expect(e.locator('main a[href*="instagram?post="]').first()).toContainText(
      'Instagram prüfen ·',
    )
    await fits(e)
    await inspectLayout(e, 'dailyTasks')
    await e.locator('.launcher').click()
    const ask = e.locator('#assistant').getByLabel('Aufgabe', { exact: true })
    const panel = e.locator('#assistant')
    await expect(e.locator('main').getByText(/Entwürfe fortsetzen/)).toHaveCount(0)
    await expect(panel.locator('.tabs button')).toHaveText(['Start', /Aufgaben/, 'Chats'])
    await expect(panel.locator('.body .task')).toHaveCount(0)
    await panel.locator('.tabs button').nth(1).click()
    await expect(panel.getByText('Nächste Aufgabe')).toBeVisible()
    await panel.locator('.tabs button').first().click()
    await panel.getByText('Alle Aufgabenbereiche', { exact: false }).first().click()
    await panel.locator('.topic').first().locator('button').first().click()
    const favorite = panel.locator('.pin').first()
    await favorite.click()
    await expect(favorite).toHaveAttribute('aria-pressed', 'true')
    const pinned = (await favorite.getAttribute('aria-label'))!.replace('Anheften · ', '')
    await panel.getByRole('button', { name: 'Start', exact: true }).click()
    await expect(panel.locator('.suggestions .chip').first()).toHaveText(pinned)
    await ask.fill('Welche Aufgaben sind offen?')
    await ask.press('Enter')
    await expect(panel).toContainText('Paten-Updates')
    await e.goto(admin + '/werkstatt/wochenplan?assistant=1')

    const waiting = e.locator('article.waiting').filter({ hasText: 'Luna' })
    await waiting.getByText('In 24 Stunden erinnern').click()
    await expect(waiting).toHaveCount(0)
    await expect
      .poll(
        async () =>
          (
            await sql`select from update_reminders where animal=${animal} and until_at>now()+interval '23 hours'`
          ).length,
      )
      .toBe(1)
    await expect(panel).toContainText('Wieder auf der Liste am')
    await e.goto(admin)
    await expect(planner).toHaveCount(0)
    await e.getByRole('link', { name: /Später erinnern/ }).click()
    await inspectLayout(e, 'reminders')
    await panel.getByRole('button', { name: 'Jetzt wieder anzeigen' }).click()
    await expect(waiting).toHaveCount(1)
    await waiting.getByText('In 24 Stunden erinnern').click()
    await expect(waiting).toHaveCount(0)
    await sql`update update_reminders set until_at=now() where animal=${animal}`
    await e.goto(admin + '/werkstatt/wochenplan?assistant=1')
    await waiting.locator('a').click()
    await e
      .locator('.inlineEditor summary')
      .filter({ hasText: /^Inhalt$/ })
      .click()
    const story = 'Luna hat heute zum ersten Mal auf meiner Schulter geschlafen.'
    await e.locator('.inlineEditor textarea').first().fill(story)
    await e.locator('.inlineEditor').getByText('Entwurf speichern und prüfen').click()

    await e.getByRole('checkbox', { name: /Alles ist korrekt/ }).check()
    await expect(panel.getByText(story, { exact: true }).filter({ visible: true })).toHaveCount(1)
    const other = await e.context().newPage()
    await other.goto(admin)
    await other.locator('.launcher').click()
    const history = other.locator('#assistant')
    await history.getByRole('button', { name: 'Chats', exact: true }).click()
    await history.getByRole('button', { name: 'Gespeicherte Entwürfe', exact: true }).click()
    await expect(history.locator('.taskcard')).toHaveAttribute('data-path', /werkstatt\/entwuerfe/)
    await other.close()
    await inspectLayout(e, 'quickReview')
    const details = panel.getByText(/Sprachfassungen prüfen/)
    await details.click()
    await expect(panel.locator('.reviewCopy')).toBeVisible()
    await details.click()
    const quick = e.locator('button[name=quick]')
    await sql`insert into preferences(member,locale,shared) values(${person},'de',false) on conflict(member) do update set shared=false,version=gen_random_uuid()`
    await quick.click()
    await expect(e.locator('#assistant')).toContainText('erneut prüfen')
    expect(
      await sql`select from supporter_updates where animal=${animal} and published is not null`,
    ).toHaveLength(0)
    const [post] =
      await sql`select id from supporter_updates where animal=${animal} and published is null`
    await panel.getByRole('link', { name: /Empfänger neu prüfen/ }).click()
    await expect(panel).toContainText('E-Mails: 1 → 0')
    await expect(e.getByRole('dialog', { name: /verwerfen/ })).toHaveCount(0)
    await expect(panel.getByRole('checkbox', { name: /Alles ist korrekt/ })).not.toBeChecked()
    await expect(panel.getByText(story, { exact: true }).filter({ visible: true })).toHaveCount(1)
    await e
      .locator('#assistant')
      .getByRole('checkbox', { name: /Alles ist korrekt/ })
      .check()
    await e.locator('#assistant button[name=quick]').click()
    await expect
      .poll(
        async () =>
          (
            await sql`select id from supporter_updates where animal=${animal} and published is not null`
          ).length,
      )
      .toBeGreaterThan(0)
    expect(
      await sql`select from notices where target=${post.id} and recipient=${person}`,
    ).toHaveLength(0)
    const api = base + '/katzen/' + animal
    const headers = { Origin: new URL(d.url()).origin, Accept: 'application/json' }
    const [hidden] =
      await sql`insert into supporter_updates(author,animal,recipient,content,published) select author,animal,author,content,now() from supporter_updates where id=${post.id} returning id`
    expect(
      (await d.request.post(api, { headers, form: { post: hidden.id, reaction: 'yes' } })).status(),
    ).toBe(404)
    expect(await sql`select from update_feedback where post=${hidden.id}`).toHaveLength(0)
    await d.goto(base)
    await d.locator('.member nav a[href$="/patenschaften"]').click()
    await expect(d.locator('.fresh')).toBeVisible()
    await d
      .locator('a[href$="/katzen/' + animal + '"]')
      .first()
      .click()
    await expect(d.locator('main')).toContainText(story)
    await d.locator('.thanks button').first().click()
    await expect(d.locator('.thanks button').first()).toHaveAttribute('aria-pressed', 'true')
    await expect(d.locator('.member nav a[href$="/patenschaften"] b')).toHaveCount(0)
    await fits(d)
    await d.getByText('Neue Nachricht senden').click()
    await d.locator('[name=message]').fill('Kuschelt sie auch mit anderen Katzen?')
    await d.locator('.composer').getByText('Abbrechen').click()
    await d.getByRole('dialog').getByText('Abbrechen').click()
    await expect(d.locator('[name=message]')).toHaveValue('Kuschelt sie auch mit anderen Katzen?')
    await d.locator('.member nav a[href$="/zahlungen"]').click()
    await d
      .getByRole('dialog', { name: /ungesendete Nachricht/ })
      .getByText('Abbrechen')
      .click()
    await expect(d.locator('[name=message]')).toHaveValue('Kuschelt sie auch mit anderen Katzen?')
    await d.getByText('Privat senden →').click()
    await expect(d.locator('.message')).toContainText('Kuschelt sie')
    await e.goto(admin)
    await expect(e.locator('main')).toContainText('Mal Danke')
    await e.locator('main a[href*="/posteingang/"]').first().click()
    const reply = e.locator('main textarea[name=message]')
    await reply.fill('Ja, am liebsten mit Elio.')
    await expect(e.locator('main')).toContainText('Entwurf gespeichert')
    await e.reload()
    await expect(reply).toHaveValue('Ja, am liebsten mit Elio.')
    await e.getByRole('button', { name: 'Antwort prüfen', exact: true }).click()
    const send = e.locator('form[action="?/send"]')
    await send.locator('[name=confirm]').check()
    await send.getByText('Antwort privat senden').click()
    await expect(e.locator('main')).toContainText('Ja, am liebsten')
    await d.goto(base + '/fragen')
    await d.locator('a[href*="?thread="]').first().click()
    await expect(d.locator('.message')).toContainText('Ja, am liebsten')
    await expect(d.getByRole('button', { name: 'Danke, erledigt' })).toBeVisible()
    await inspectLayout(d, 'resolveAnswer')
    await d.getByText('Antworten', { exact: true }).click()
    await d.locator('.message textarea').fill('Wie schön!')
    await d.locator('.message').getByText('Privat senden →').click()
    await expect(d.locator('.message')).toContainText('Wie schön!')
    await expect(d.getByRole('button', { name: 'Danke, erledigt' })).toHaveCount(0)
    const [thread] = await sql`select id from questions where asker=${person} and animal=${animal}`
    await sql`insert into question_messages(id,question,author,answer,body) values(gen_random_uuid(),${thread.id},'00000000-0000-4000-8000-000000000001',true,'Liebe Grüsse!')`
    await d.reload()
    await d.getByRole('button', { name: 'Danke, erledigt' }).click()
    await expect(d.locator('.message')).toContainText('Abgeschlossen')
    await expect(d.locator('main [role=alert]')).toHaveCount(0)
    await e.goto(admin + '/beitraege/personen')
    await e.locator('main input[type=search]').fill(email)
    await e.locator('main a').filter({ hasText: email }).click()
    await expect(e.locator('main')).toContainText('Luna')
    await expect(e.locator('main')).toContainText('Spendenverlauf')
    await fits(e)
    expect((await d.request.get(e.url())).status()).toBe(403)
    await e.getByText('Patenschaft oder Spende erfassen', { exact: false }).click()
    await expect(e.locator('main input[name=account]')).toHaveValue(person)
    await e.getByText('+ Patenschaft', { exact: true }).click()
    await expect(
      e.locator('main select[name=animal] option[value="' + animal + '"]'),
    ).toBeDisabled()
    await expect(e.locator('.existing a')).toContainText('Luna · Patras')
    // Once linked, a second manual agreement must never open online checkout.
    await sql`insert into direct_donors(email,name,language,address,phone,history,member,accepted,delivery)
     values(${email},'Bea','de','','','[]',${person},now(),'accepted')`
    await e.goto(admin + '/beitraege/personen?person=' + person)
    await e.getByRole('link', { name: /Patenschaft hinzufügen/ }).click()
    const manual = e.locator('main form').filter({ has: e.locator('[name=op][value=assign]') })
    const second = '00000000-0000-4000-8000-000000000010'
    await expect(manual.locator('option[value="' + animal + '"]')).toBeDisabled()
    await expect(e.locator('.existing a')).toContainText('Luna · Patras')
    await manual.locator('select').selectOption(second)
    await manual.locator('input[name=value]').fill('0')
    await manual.locator('input[name=confirm]').check()
    await manual.getByRole('button', { name: 'Änderung speichern' }).click()
    await expect(e.locator('main')).toContainText('Bitte prüfe Katze')
    await expect(manual.locator('select')).toHaveValue(second)
    await expect(manual.locator('input[name=value]')).toHaveValue('0')
    await manual.locator('input[name=value]').fill('32')
    await manual.locator('input[name=confirm]').check()
    await manual.getByRole('button', { name: 'Änderung speichern' }).click()
    await expect
      .poll(
        async () =>
          (
            await sql`select s.amount from direct_sponsorships s join direct_donors d on s.donor=d.id where d.member=${person} and s.animal=${second}`
          )[0]?.amount,
      )
      .toBe(3200)
    await d.goto(base)
    await expect(d.locator('.direct a[href$="/katzen/' + second + '"]')).toBeVisible()
    expect(await sql`select from payment_orders where payer=${person}`).toHaveLength(1)
    await e.goto(admin + '/beitraege/personen?person=' + person)
    await expect(e.locator('main')).toContainText('Luna · Athen')
    await expect(e.locator('main')).toContainText('Luna · Patras')
    await expect(e.locator('main')).toContainText('32,00 CHF pro Monat · Überweisung')
    await expect(e.locator('main')).toContainText('15,00 CHF pro Monat · TWINT')
    await fits(e)
    await inspectLayout(e, 'supporterLookup')
    await expect(e.locator('.records')).not.toHaveCount(0)
    await expect(e.locator('main')).toContainText('Luna · Patras · 15,00')
    await d.goto(base + '/zahlungen?period=all')
    await expect(d.locator('.record a[href*="/katzen/"]')).toContainText('Luna · Patras')
    await d.getByRole('link', { name: /Pascale kontaktieren/ }).click()
    const compose = d.locator('dialog[open]')
    await expect(compose.locator('select')).toHaveValue('4')
    await expect(compose.locator('textarea')).toHaveValue(/Luna · Athen/)
    await expect(compose.locator('textarea')).not.toHaveValue(/CHF|32|Patras/)
    await expect(compose.locator('textarea')).toBeEditable()
    await compose.getByRole('button', { name: /Schließen|Schliessen/ }).click()
    await d.goto(api)
    await d.getByText('Neue Nachricht senden').click()
    await d.locator('.composer textarea').fill('Test bitte verwerfen')
    await d.locator('.member nav a[href$="/zahlungen"]').click()
    await d
      .getByRole('dialog', { name: /ungesendete Nachricht/ })
      .getByRole('button', { name: 'Verwerfen' })
      .click()
    await expect(d).toHaveURL(/zahlungen$/)
    await d.goto(api)
    await expect(d.locator('.composer textarea')).toHaveCount(0)
    await e.goto(admin + '/beitraege')
    const actions = e.locator('.finance-actions')
    await expect(actions.getByRole('link')).toHaveCount(5)
    await fits(e)
    await inspectLayout(e, 'financeActions')
    await e.locator('.launcher').click()
    await panel.getByRole('button', { name: 'Chats', exact: true }).click()
    await expect(panel.locator('.history-head')).toBeVisible()
    await expect(panel.locator('.draftLink')).toHaveCount(0)
    expect(errors).toEqual([])
  } finally {
    await sql.end()
    await d.close()
  }
})
