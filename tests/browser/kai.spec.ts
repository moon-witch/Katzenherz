import { checkCorner } from './reviewCorner'
import { test, expect } from '@playwright/test'
import { blank } from '../../src/lib/profile'
import { operator, begin, register, verify, device } from './editorLogin'
import { readFileSync } from 'node:fs'
import { storage } from '../../src/lib/server/media/storage'
import { webConfig } from '../../src/lib/server/config'
import postgres from 'postgres'
import { checkout, reconcile } from '../../src/lib/server/payments/payments'
import { association } from '../../src/lib/association'
test('Kai release widgets and protected transitions', async ({ page, browserName }, info) => {
  test.skip(browserName !== 'chromium', 'CDP passkey')
  test.setTimeout(110000)
  const credential = await device(page)
  operator('enrol', await begin(page))
  await register(page)
  await verify(page)
  const key = await credential()
  page.setDefaultTimeout(7500)
  const sql = postgres(process.env.DATABASE_URL!)
  const panel = page.locator('#assistant')
  const work = panel.locator('section.work')
  const open = async (tool: string) => {
    await page.goto('/de/admin/werkstatt/' + tool + '?assistant=1')
    await expect(work).toBeVisible()
  }
  try {
    await page.setViewportSize({ width: 1440, height: 960 })
    await page.goto('/de/admin/beitraege')
    await checkCorner(page, info, 'admin')
    await page.goto('/de/admin')
    await page.locator('html[data-hydrated=true]').waitFor()
    const widthBefore = await page.locator('.workspace .surface').evaluate((el) => el.clientWidth)
    await page.locator('.launcher').click()
    await expect(panel).toBeVisible()
    await panel.getByLabel('Breite ändern').click()
    expect(await page.locator('.workspace .surface').evaluate((el) => el.clientWidth)).toBe(
      widthBefore,
    )
    const questionField = panel.getByLabel('Aufgabe', { exact: true })
    await questionField.fill('welche katzen sind ausgeblendet')
    await questionField.press('Enter')
    await expect(panel.locator('.animal')).toHaveCount(1)
    await expect(panel.locator('.animal')).toContainText('Theo')
    const aiMode = panel.locator('.cap .ai-mode')
    await expect(aiMode).toHaveText('Ohne KI')
    const start = panel.getByRole('button', { name: 'Start', exact: true })
    await start.click()
    await panel.getByText('Katze anlegen', { exact: true }).first().click()
    await expect(aiMode).toHaveText('KI-gestützt')
    await start.click()
    await questionField.fill('welche katzen sind ausgeblendet')
    await questionField.press('Enter')
    await expect(aiMode).toHaveText('Ohne KI')
    await page.mouse.click(14, 330)
    await expect(panel).toBeHidden()
    await page.locator('.launcher').click()
    await expect(panel.locator('.animal')).toContainText('Theo')
    await panel.getByLabel('Breite ändern').click()
    await panel.getByRole('button', { name: 'Start', exact: true }).click()
    await panel.getByText('Alle Aufgabenbereiche').click()
    const topics = panel.getByRole('region', { name: 'Alle Aufgabenbereiche' })
    const buttons = topics.locator('button[aria-expanded]')
    await expect(buttons).toHaveCount(6)
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 960 })
      const first = buttons.first()
      await first.press('Enter')
      await expect(topics.getByText('Lebensstatus prüfen')).toBeInViewport({ ratio: 1 })
      await expect.poll(() => topics.evaluate((n) => n.scrollWidth - n.clientWidth)).toBeLessThan(2)
      await page.screenshot({
        path: info.outputPath('topics' + width + '.png'),
        animations: 'disabled',
      })
      await first.press('Space')
      await expect(topics.getByText('Profil bearbeiten')).toBeHidden()
    }
    const taskSearch = topics.getByRole('searchbox')
    await taskSearch.fill('frühere Spenden')
    await expect(topics.getByText('Bestehende Spender einladen')).toBeVisible()
    await taskSearch.clear()
    await buttons.nth(2).click()
    await topics.getByText('Startseite gestalten').click()
    const pick = async (name: string, term: string) => {
      const picker = work.locator('[data-choice-name="' + name + '"]')
      await picker.getByRole('button').first().click()
      await picker.getByRole('searchbox').fill(term)
      await expect(picker.locator('button[aria-pressed]')).toHaveCount(1)
      if (process.env.KH_PICKER_CAPTURE)
        await picker.screenshot({ path: '.local/pick-' + name + '.png' })
      await picker.locator('button[aria-pressed]').filter({ hasText: term }).first().click()
    }
    await expect(work.locator('[data-choice-name=story]')).toBeAttached()
    await expect(work.locator('[data-choice-name=gallery1]')).toBeAttached()
    const [{ id }] = await sql`select id from users where email='editor@example.test'`
    const person = crypto.randomUUID(),
      animal = '00000000-0000-4000-8000-000000000011'
    await sql`insert into users(id,name,email)values(${person},'Test','kai-reader@example.test')`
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
    await sql`insert into settlement_reports(day,checked,provider,booked,issues)
      values((now() at time zone 'Europe/Zurich')::date-2,now(),'3400','3400','[]')
      on conflict(day) do update set provider='3400',booked='3400',issues='[]'`
    await page.goto('/de/admin/beitraege')
    const trend = page.locator('.trend')
    await page.locator('html[data-hydrated=true]').waitFor()
    const transactions = page.locator('.finance details').filter({ hasText: 'Vorgänge' })
    const summary = transactions.locator('summary')
    const transaction = transactions.getByText('Vorgang ansehen →').first()
    await expect(summary).toBeVisible()
    await expect(transaction).toBeHidden()
    await summary.click()
    await expect(transaction).toBeVisible()
    await summary.click()
    await expect(transaction).toBeHidden()
    await page.getByLabel('Referenz suchen').fill(order)
    await expect(transaction).toBeVisible()
    await expect(transaction).toHaveAttribute('href', '/de/admin/beitraege/' + order)
    await trend.getByLabel('Tag auswählen').selectOption({ index: 27 })
    await expect(trend.locator('.reconciliation')).toContainText('Keine Abweichungen')
    await expect(trend.locator('.reconciliation dd').first()).toContainText('34')
    await trend.getByLabel('Nächster Tag').click()
    await expect(trend.locator('.reconciliation')).not.toContainText('34.00')
    const entry = crypto.randomUUID()
    const story = {
      title: 'Test Kai Sonne',
      story: 'Eine Testgeschichte',
      location: 'Chania',
      source: 'Test',
      byline: 'Kai Test',
      translations: {},
      caption: '',
      alt: '',
    }
    const media = storage(webConfig.parse(process.env))
    const photo = await media.prepare(
      new File([readFileSync('static/photos/cali.webp')], 'fixture.webp'),
    )
    const [pic] =
      await sql`insert into story_revisions(entry,author,content,photo,checksum,approval,review,published) values(gen_random_uuid(),${id},${sql.json({ ...story, title: 'Fixture Photo Katzenkinderzimmer', caption: 'Chania · KatzenHerz', alt: 'Test photo' })},${photo.id},${photo.checksum},gen_random_uuid(),'{}',now()) returning version`
    await media.release(photo.id, pic.version)
    const [dest] =
      await sql`insert into story_revisions(entry,author,content,approval,review,published) values(gen_random_uuid(),${id},${sql.json({ ...story, title: 'Fixture Target' })},gen_random_uuid(),'{}',now()) returning version`
    const [live] =
      await sql`insert into story_revisions(entry,author,content,approval,review,published) values(${entry},${id},${sql.json(story)},gen_random_uuid(),'{}',now()) returning version`
    await page.goto('/de/admin/inhalte/' + entry)
    await page.locator('html[data-hydrated=true]').waitFor()
    await page.locator('.launcher').click()
    await panel.getByRole('button', { name: 'Start', exact: true }).click()
    const resumeEntry = panel.getByRole('button', { name: /Hier weiterarbeiten/ })
    await expect(resumeEntry).toContainText('Inhalte → Geschichten → Test Kai Sonne')
    await resumeEntry.click()
    await expect(panel.locator('.inlineEditor')).toContainText('Ohne Aktion')
    const galleryButton = panel.getByRole('button', { name: 'Fotogalerie bearbeiten' })
    await expect(
      panel.locator('.inlineEditor .form-section').filter({ hasText: 'Bildunterschrift' }),
    ).toHaveCount(0)
    await galleryButton.click()
    const storyGallery = panel.getByRole('region', { name: 'Fotogalerie' })
    await expect(storyGallery).toContainText('Titelbild der Geschichte')
    await storyGallery.locator('input[type=file]').setInputFiles('static/photos/cali.webp')
    await storyGallery.getByLabel('Alternativtext').fill('Testbild')
    await storyGallery.getByLabel('Bildunterschrift').fill('Testtext')
    await storyGallery.getByText('Zurück zur Geschichte').click()
    await galleryButton.click()
    await expect(storyGallery.getByLabel('Bildunterschrift')).toHaveValue('Testtext')
    await storyGallery.getByText('Dateiauswahl aufheben').click()
    await expect(storyGallery.locator('img')).toHaveCount(0)
    await storyGallery.getByText('Zurück zur Geschichte').click()
    await panel.getByText('Eintrag verwalten', { exact: true }).click()
    await panel.getByText('Geschichte archivieren').click()
    await page
      .getByRole('dialog', { name: 'Ungespeicherte Eingaben verwerfen?' })
      .getByRole('button', { name: 'Verwerfen' })
      .click()
    await expect(work.getByLabel('Interner Grund')).toBeVisible()
    await expect(work).toContainText('Test Kai Sonne')
    expect(await sql`select from published_stories where entry=${entry}`).toHaveLength(1)
    await sql`insert into story_revisions(entry,previous,author,content) values(${entry},${live.version},${id},${sql.json(story)}),(gen_random_uuid(),null,${id},${sql.json({ ...story, title: 'Test Kai Mond' })})`
    const section = 'kontakt'
    const copy = { de: [...association.de[section]] }
    const [old] =
      await sql`insert into page_revisions(section,author,content,language,approval,published) values(${section},${id},${sql.json(copy)},'de',gen_random_uuid(),now()-interval '1 day') returning version`
    copy.de[0] = 'Test Kontakt'
    await sql`insert into page_revisions(section,author,previous,base,content,language,approval,published) values(${section},${id},${old.version},${old.version},${sql.json(copy)},'de',gen_random_uuid(),now())`
    const ref = crypto.randomUUID()
    const [event] =
      await sql`insert into local_provider_events(id,reference,intent,method,account,currency,amount,kind,period,occurred,processed,result) values(gen_random_uuid(),${ref},gen_random_uuid(),'TWINT','kh-local','CHF',1500,'paid',0,now(),now(),'unmatched') returning id`
    await sql`insert into payment_cases(event,reason) values(${event.id},'unmatched')`
    for (const tool of [
      'startseite',
      'auswahl',
      'medien',
      'instagram',
      'suche',
      'entwuerfe',
      'sprachen',
      'seiten',
      'wochenplan',
      'zahlungen',
      'ruecknahme',
    ]) {
      if (tool === 'instagram') {
        await page.goto('/de/admin/instagram?assistant=1')
        await expect(panel.getByText('Manuell hochladen')).toBeVisible()
      } else await open(tool)
      for (const width of [390, 768, 1440]) {
        await page.setViewportSize({ width, height: width === 390 ? 844 : 960 })
        await page.evaluate(() => document.fonts.ready)
        expect(
          await (tool === 'instagram' ? panel : work).evaluate(
            (e) => e.scrollWidth - e.clientWidth,
          ),
          tool + ' ' + width,
        ).toBeLessThan(3)
        await page.screenshot({
          animations: 'disabled',
          path: info.outputPath(tool + width + '.png'),
        })
      }
    }
    await open('suche')
    await expect(work.locator('article')).toHaveCount(3)
    await work.getByText(/Mehr anzeigen/).click()
    expect(await work.locator('article').count()).toBeGreaterThan(3)
    await work.getByLabel('Titel').fill('Test Kai')
    await expect(work.locator('article')).toHaveCount(2)
    await expect(work.getByLabel('Titel')).toBeFocused()
    await expect(work.locator('article').filter({ hasText: 'Test Kai' })).toHaveCount(2)
    await work
      .locator('article')
      .filter({ hasText: 'Test Kai Mond' })
      .getByText('Bearbeiten')
      .click()
    await expect(panel.locator('[name=title]')).toHaveValue('Test Kai Mond')
    const content = panel.locator('.inlineEditor summary').filter({ hasText: /^Inhalt$/ })
    await expect(content).toBeVisible()
    await expect(panel.locator('.inlineEditor .form-section[open]')).toHaveCount(0)
    await content.press('Enter')
    const title = panel.locator('.inlineEditor [data-mirror=title]')
    await title.fill('')
    await content.click()
    await expect(title).toBeHidden()
    await panel.locator('.inlineEditor').getByText('Entwurf speichern und prüfen').click()
    await expect(title).toBeFocused()
    await title.fill('Test Kai Mond')
    const snippet = panel.locator('.inlineEditor .snippet')
    await panel
      .locator('.inlineEditor')
      .getByLabel('Deutscher Ausgangstext')
      .fill('In Chania spielt sie. Zweiter Satz bleibt.')
    await snippet.getByText('Vorschau für Suche & Teilen').click()
    await expect(snippet).toContainText('In Chania spielt sie.')
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 960 })
      await snippet.scrollIntoViewIfNeeded()
      expect(await snippet.evaluate((n) => n.scrollWidth - n.clientWidth)).toBeLessThan(2)
      await page.screenshot({
        path: info.outputPath('search' + width + '.png'),
        animations: 'disabled',
      })
    }
    await snippet.getByText('Klareren Einstieg vorschlagen').click()
    await expect(panel.locator('.proposal')).toContainText('Mond')
    await expect(panel.locator('[name=story]')).toHaveValue(
      'In Chania spielt sie. Zweiter Satz bleibt.',
    )
    await panel.getByText('Vorschlag übernehmen', { exact: true }).click()
    await expect(panel.locator('[name=story]')).toHaveValue(
      'Mond spielt in Chania. Zweiter Satz bleibt.',
    )
    expect(
      await sql`select from published_stories where content->>'title'='Test Kai Mond'`,
    ).toHaveLength(0)
    await open('sprachen')
    const sun = work.locator('article').filter({ hasText: 'Test Kai Sonne' })
    await sun.getByText('Manuell bearbeiten').click()
    await sun
      .getByText('Auf English bearbeiten')
      .or(sun.getByText('Auf Englisch bearbeiten'))
      .click()
    await expect(panel.locator('.inlineEditor')).toContainText('Eine Testgeschichte')
    await expect(panel.locator('.inlineEditor textarea')).toHaveCount(1)
    const inline = panel.locator('.inlineEditor')
    await inline.locator('textarea').fill('A test story')
    await inline.locator('input[type=text]').fill('Test sunshine')
    await expect(inline.getByRole('checkbox')).toHaveCount(0)
    await inline.getByText('Entwurf speichern und prüfen').click()
    await expect(panel.locator('form[action="?/review"]')).toBeVisible()
    expect(
      (await sql`select content from kai_work where id=${entry}`)[0].content.translations.en.story,
    ).toBe('A test story')
    await open('entwuerfe')
    await work.getByText('Auf diesem Gerät', { exact: true }).click()
    await work.getByText('Lokale Notizen und Uploads öffnen').click()
    await expect(panel.locator('.offline textarea')).toBeVisible()
    const space = panel.getByText('Speicher prüfen', { exact: true })
    await space.scrollIntoViewIfNeeded()
    const pos = await space.boundingBox()
    await space.click()
    await expect(panel.locator('.space span')).not.toBeEmpty()
    expect((await space.boundingBox())?.y).toBeCloseTo(pos!.y, 0)
    await expect(panel.getByText('Abmelden')).toHaveCount(0)
    await open('entwuerfe')
    const discard = work
      .locator('article')
      .filter({ hasText: 'Test Kai Sonne' })
      .getByText('Verwerfen')
    await discard.click()
    await page.locator('dialog.decision').getByText('Abbrechen').click()
    await discard.click()
    await page.locator('dialog.decision').getByText('Verwerfen', { exact: true }).click()
    await expect(panel.getByText('✓ Entwurf verworfen')).toBeVisible()
    expect(await sql`select from published_stories where entry=${entry}`).toHaveLength(1)
    await open('seiten')
    await work.locator('article').filter({ hasText: 'kontakt' }).getByRole('link').first().click()
    await work.getByText('Als neuen Entwurf übernehmen').click()
    await expect(panel.getByText('✓ Seitenversion übernommen')).toBeVisible()
    await expect(panel.locator('form[action="?/review"]')).toBeVisible()
    await open('zahlungen')
    await work
      .locator('article')
      .filter({ has: page.getByLabel('Referenz anzeigen') })
      .first()
      .getByRole('link')
      .click()
    await work.locator('[name=ticket]').fill(ref)
    await work.getByText('Übergabe dokumentieren').click()
    await page.locator('dialog.decision button').last().click()
    await expect(panel.getByText('✓ Übergabe dokumentiert')).toBeVisible()
    await work.getByLabel('Belegreferenz des bestätigten Ereignisses').fill(ref)
    await work.getByText('Beleg prüfen und abschließen').click()
    await page.locator('dialog.decision button').last().click()
    await expect(work.getByRole('alert')).toContainText('Kein eindeutiger')
    await open('ruecknahme')
    await work.locator('article').filter({ hasText: 'Test Kai Sonne' }).getByRole('link').click()
    await work.getByLabel('Interner Grund').fill('Nur ein Test')
    await work.locator('select').selectOption('correct')
    await work.getByRole('button', { name: 'Zurückziehen', exact: true }).click()
    await page.locator('dialog.decision button').last().click()
    await expect(panel.getByText('✓ Zurückgezogen')).toBeVisible()
    await expect(panel.locator('[name=title]')).toHaveValue('Test Kai Sonne')
    expect(await sql`select from published_stories where entry=${entry}`).toHaveLength(0)
    const storyField = panel.locator('.inlineEditor textarea[data-mirror=story]')
    const checked = page.waitForResponse(
      (r) =>
        r.url().endsWith('/api/admin/spelling') && !!r.request().postData()?.includes('Katzze'),
    )
    await content.click()
    await storyField.fill('Eine Katzze')
    expect((await checked).status()).toBe(200)
    await panel.getByRole('button', { name: 'Vorschlag für Katzze' }).hover()
    await panel.getByRole('button', { name: 'Katze übernehmen' }).click()
    await expect(storyField).toHaveValue('Eine Katze')
    const [withdrawal] =
      await sql`select id from audit where action='kai-withdraw' and actor=${id} order by at desc limit 1`
    await page.goto('/de/admin/verlauf?event=' + withdrawal.id)
    const eventCard = page.locator('.highlight')
    await expect(eventCard.locator('dt')).toContainText(['Ausgeführt von', 'Interner Grund'])
    await eventCard.screenshot({ path: info.outputPath('event.png') })
    for (const text of ['Test Kai Sonne', 'Nur ein Test', 'Korrektur geöffnet', 'Blogeintrag'])
      await expect(eventCard).toContainText(text)
    await page.setViewportSize({ width: 390, height: 844 })
    await open('wochenplan')
    const cat = work.locator('article.waiting').filter({ hasText: 'kai-reader@example.test' })
    await expect(cat).toContainText('Seit 41 Tagen')
    await cat.locator('summary').filter({ hasText: 'Wer wartet?' }).click()
    await expect(cat.getByText('kai-reader@example.test')).toBeVisible()
    await cat.getByRole('link').click()
    await content.click()
    const recipient = panel.locator('.inlineEditor').getByLabel('Empfänger')
    await expect(recipient).toHaveValue('shared')
    await expect(aiMode).toHaveText('KI-gestützt')
    await recipient.selectOption(person)
    await expect(aiMode).toHaveText('Ohne KI')
    await expect(panel.getByRole('button', { name: 'Hinweise zu OpenAI' })).toHaveCount(0)
    await recipient.selectOption('shared')
    await expect(aiMode).toHaveText('KI-gestützt')
    await expect(panel.locator('[name=animal]')).toHaveValue(animal)
    const [post] =
      await sql`insert into supporter_updates(author,animal,recipient,content,review,published)
      values(${id},${animal},${person},'{"story":"Test nur für Kai"}',${sql.json({ snapshot: { readers: [person], emails: [] } })},now()) returning id`
    await open('ruecknahme')
    await work.locator('article').filter({ hasText: 'Test nur für Kai' }).getByRole('link').click()
    await work.locator('summary').click()
    await expect(work).toContainText('kai-reader@example.test')
    await work.getByLabel('Interner Grund').fill('Korrekturtest')
    await work.locator('select').selectOption('correct')
    await work.getByRole('button', { name: 'Zurückziehen', exact: true }).click()
    await page.locator('dialog.decision button').last().click()
    await expect(panel.locator('[name=recipient]')).toHaveValue(person)
    await expect(panel.locator('.snippet')).toHaveCount(0)
    await content.click()
    await panel.locator('.inlineEditor textarea').first().fill('Test korrigiert')
    await panel.locator('.inlineEditor').getByText('Entwurf speichern und prüfen').click()
    const review = panel.locator('form[action="?/review"]')
    await review.getByRole('checkbox').check()
    await review.getByText('Zur Vorschau').click()
    await panel.getByText('Empfänger prüfen').click()
    const publish = panel.getByRole('button', { name: 'Update für Paten freigeben' })
    await publish.click()
    await expect(panel.locator('[name=notify]')).toBeFocused()
    await panel.locator('[name=notify]').selectOption('no')
    await publish.click()
    await expect
      .poll(
        async () =>
          (
            await sql`select from supporter_updates where "correctionOf"=${post.id} and recipient=${person} and published is not null and not notify`
          ).length,
      )
      .toBe(1)
    expect(
      await sql`select from notices n join supporter_updates p on p.id=n.target where p."correctionOf"=${post.id}`,
    ).toHaveLength(0)
    for (const [name, place, file] of [
      ['Eros', 'Chania', 'pirate'],
      ['Lumi', 'Peristeri', 'amber'],
    ]) {
      const cat = crypto.randomUUID(),
        rev = crypto.randomUUID()
      const asset = await media.prepare(
        new File([readFileSync(`static/photos/${file}.webp`)], 'fixture.webp'),
      )
      await sql`insert into locations(name) values(${place}) on conflict do nothing`
      await sql`insert into animals(id,name,sex,"locationId",listed,available) select ${cat},${name},'w',id,true,true from locations where name=${place}`
      await sql`insert into profiles(id,"animalId",author,story,"publishedAt",current,rights,photo,alt) values(${rev},${cat},${id},'Test',now(),true,true,${rev},'Testbild')`
      await sql`insert into profile_assets(id,author,animal,checksum)values(${asset.id},${id},${cat},${asset.checksum})`
      await sql`insert into profile_publications(operation,revision,asset,content,review,request)values(gen_random_uuid(),${rev},${asset.id},${sql.json({ ...blank, name, location: place, detectedCoat: 'tabby', story: 'Test', alt: 'Testbild', rights: true, sex: 'w' })},'{}',gen_random_uuid())`
      await media.release(asset.id, rev)
    }
    const lead = crypto.randomUUID()
    await sql`insert into campaigns(id,slug,title,purpose,target,closes,open,released)
      values(${lead},'spotlight','Fixture Hauptaktion','Test',10000,now()+interval '3 years',true,now()),
      (gen_random_uuid(),'extra-one','Fixture A','Test',10000,now()+interval '1 month',true,now()),
      (gen_random_uuid(),'extra-two','Fixture B','Test',10000,now()+interval '2 months',true,now()),
      (gen_random_uuid(),'expired','Fixture expired','Test',10000,now()-interval '1 day',true,now())`
    await open('startseite')
    for (const summary of await work.locator('form[action$="compose"] details summary').all())
      await summary.click()
    await pick('gallery1', 'Lumi · Peristeri')
    await pick('gallery2', 'Eros · Chania')
    await work.getByRole('button', { name: 'Katze 2 nach vorne' }).click()
    await expect(work.locator('[data-choice-name=gallery1]')).toContainText('Eros')
    await expect(work.locator('select[name=campaign]')).not.toContainText('Fixture expired')
    await work.locator('select[name=campaign]').selectOption(lead)
    await pick('chania', 'Eros · Chania')
    await pick('peristeri', 'Lumi · Peristeri')
    await pick('story', 'Fixture Photo')
    await work.getByText('Vorschau erstellen').click()
    const highlights = page.locator('.highlights')
    const checkCards = async () => {
      await expect(highlights.locator('h3')).toHaveText([
        'Fixture Photo Katzenkinderzimmer',
        'Eros',
        'Lumi',
      ])
      await highlights.scrollIntoViewIfNeeded()
      expect(
        await highlights.evaluate(async (n) => {
          await document.fonts.ready
          await Promise.all([...n.querySelectorAll('img')].map((img) => img.decode()))
          return (
            n.scrollWidth <= n.clientWidth + 1 &&
            [...n.querySelectorAll('a')].every(
              (a) =>
                a.querySelector('h3')!.getBoundingClientRect().top >=
                a.querySelector('img')!.getBoundingClientRect().bottom,
            )
          )
        }),
      ).toBe(true)
    }
    await checkCards()
    const previewPage = await page.context().newPage()
    await previewPage.goto((await work.getByText('Ganze Startseite ansehen').getAttribute('href'))!)
    await expect(previewPage.locator('.front')).toContainText('Eros')
    await expect(previewPage.locator('.mission + #hauptaktion h2')).toHaveText(
      'Fixture Hauptaktion',
    )
    await previewPage.goto('/de')
    await expect(previewPage.locator('.current h2')).not.toHaveText('Fixture Hauptaktion')
    await previewPage.close()
    expect(await sql`select from kai_compositions where published is not null`).toHaveLength(0)
    await work.getByText('Startseite freigeben').click()
    await page.locator('dialog.decision button').last().click()
    await expect(work.getByText('Freigegebene Auswahl')).toBeVisible()
    await page.goto('/de')
    const original = page.viewportSize()!
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 960 })
      await checkCards()
      await expect(page.locator('.current h2')).toHaveText('Fixture Hauptaktion')
      await expect(page.locator('a.rapid')).toHaveCount(0)
      await expect(page.locator('.current .action')).toHaveCount(1)
      for (const link of await page.locator('.current .action, a.rapid').all())
        await expect(link).toHaveAttribute('href', '/de/aktionen/spotlight')
      await expect(page.locator('.more a[href$="/spotlight"]')).toHaveCount(0)
      if (width === 768) {
        const lines = await highlights
          .locator('h3')
          .first()
          .evaluate((h) => h.clientHeight / parseFloat(getComputedStyle(h).lineHeight))
        expect(lines).toBeLessThan(2.1)
      }
      await highlights.screenshot({
        path: info.outputPath('selection' + width + '.png'),
        animations: 'disabled',
      })
    }
    await page.setViewportSize(original)
    await sql`update campaigns set open=false where id=${lead}`
    await page.reload()
    await expect(page.locator('.current h2')).not.toHaveText('Fixture Hauptaktion')
    await open('startseite')
    await expect(work.locator('select[name=campaign]')).toHaveValue('')
    await expect(work.locator('input[name=story]')).toHaveValue(pic.version)
    await expect(work.locator('summary').filter({ hasText: 'Galerie' })).toContainText(
      'Eros · Lumi',
    )
    await work.locator('summary').filter({ hasText: 'Geschichten im Mittelpunkt' }).click()
    await pick('story2', 'Fixture Target')
    await work.getByRole('button', { name: 'Geschichte 2 nach vorne' }).click()
    await work.getByText('Vorschau erstellen').click()
    await expect(highlights.locator('.report h3')).toHaveText([
      'Fixture Target',
      'Fixture Photo Katzenkinderzimmer',
    ])
    await work.getByText('Auswahl ändern').click()
    await expect(work.locator('input[name=story2]')).toHaveValue(pic.version)
    await page.goto('/de')
    const profilePath = await highlights.locator('.cat').first().getAttribute('href')
    await page.goto('/de/admin?assistant=1')
    const request = panel.getByLabel('Aufgabe', { exact: true })
    await request.fill('ich möchte ein weiteres foto für eros hinzufügen')
    await request.press('Enter')
    await panel.getByRole('button', { name: /Eros · Chania/ }).click()
    const gallery = panel.getByRole('region', { name: 'Fotogalerie' })
    const gallerySave = gallery.getByText('Entwurf speichern und prüfen')
    await gallery.getByText('Alle Profilfelder').click()
    await panel
      .locator('.inlineEditor summary')
      .filter({ hasText: /^Profil$/ })
      .click()
    const coat = panel.locator('.inlineEditor [data-entry=coat] select')
    await expect(coat.locator('option:checked')).toHaveText('Automatisch (Getigert)')
    await coat.selectOption('black')
    await expect(coat.locator('option:checked')).toHaveText('Schwarz')
    await coat.selectOption('')
    await expect(coat.locator('option:checked')).toHaveText('Automatisch (Getigert)')
    await expect(
      panel.locator('.inlineEditor .form-section').filter({ hasText: 'Bildtexte' }),
    ).toHaveCount(0)
    await galleryButton.click()
    await gallery.getByRole('button', { name: 'Foto 1 bearbeiten' }).click()
    await expect(gallery.getByLabel('Alternativtext')).toHaveValue('Testbild')
    await gallery.getByText('Foto hinzufügen').click()
    await gallery.locator('input[type=file]').setInputFiles('static/photos/cali.webp')
    await expect(gallerySave).toBeDisabled()
    await gallery.getByLabel('Alternativtext').fill('Eros im Garten')
    await gallery.getByRole('checkbox').check()
    await gallery.getByRole('button', { name: 'Foto 2 als Titelbild' }).click()
    await expect(panel.locator('.sync')).toHaveText('Chat gespeichert')
    await page.reload()
    await expect(gallery.getByLabel('Alternativtext')).toHaveValue('Eros im Garten')
    await expect(gallerySave).toBeEnabled()
    await expect(gallery.locator('img').first()).toHaveAttribute('alt', 'Eros im Garten')
    await gallery.getByRole('button', { name: 'Foto 2 nach unten' }).click()
    await expect(gallery.locator('img').first()).toHaveAttribute('alt', 'Testbild')
    await gallery.getByRole('button', { name: 'Foto 2 als Titelbild' }).click()
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 960 })
      await expect(gallery.locator('img')).toHaveCount(2)
      await gallery.evaluate(async (n) =>
        Promise.all([...n.querySelectorAll('img')].map((img) => img.decode())),
      )
      expect(await gallery.evaluate((n) => n.scrollWidth - n.clientWidth)).toBeLessThan(2)
      await gallery.screenshot({
        path: info.outputPath('gallery' + width + '.png'),
        animations: 'disabled',
      })
    }
    await gallerySave.click()
    await expect(panel.locator('.taskcard')).toHaveAttribute('data-path', /step=review/)
    const reader = await page.context().newPage()
    await reader.goto(profilePath!)
    await expect(reader.locator('.strip button')).toHaveCount(0)
    const galleryPreview = await page.context().newPage()
    await galleryPreview.goto(
      (await panel.getByRole('link', { name: /Vorschau der Seite öffnen/ }).getAttribute('href'))!,
    )
    await expect(galleryPreview.locator('.strip button')).toHaveCount(2)
    await galleryPreview.close()
    await panel.locator('form[action="?/review"] input[type=checkbox]').check()
    await panel.getByText('Zur Freigabe', { exact: true }).click()
    await expect(panel.getByRole('link', { name: /Vorschau der Seite öffnen/ })).toHaveCount(0)
    await expect(panel.locator('.strip button')).toHaveCount(0)
    await panel.getByText('Profil freigeben', { exact: true }).click()
    await expect
      .poll(async () => {
        await reader.reload()
        return reader.locator('.strip button').count()
      })
      .toBe(2)
    await expect(reader.locator('article .picture img')).toHaveAttribute('alt', 'Eros im Garten')
    await reader.locator('.strip button').last().click()
    await expect(reader.locator('article .picture img')).toHaveAttribute('alt', 'Testbild')
    await reader.locator('article .picture img').evaluate((img: HTMLImageElement) => img.decode())
    await reader.close()
    await page.setViewportSize(original)
    await page.goto('/de/admin?assistant=1')
    const askKai = async (message: string) => {
      await request.fill(message)
      await request.press('Enter')
    }
    await askKai('Welche Aufgaben sind offen?')
    const taskAnswer = panel.locator('.task-answer')
    await expect(taskAnswer).toBeVisible()
    await expect(panel.getByRole('button', { name: 'Aufgabe abbrechen' })).toHaveCount(0)
    const taskLinks = taskAnswer.getByRole('link')
    const count = Number(
      (await panel.getByRole('button', { name: /Aufgaben \(/ }).innerText()).match(/\d+/)?.[0],
    )
    expect(count).toBeGreaterThan(0)
    await expect(taskLinks).toHaveCount(count)
    await expect(taskAnswer.getByRole('status')).toHaveText(
      count === 1
        ? 'Aktuell ist eine Aufgabe offen.'
        : 'Aktuell sind ' + count + ' Aufgaben offen.',
    )
    await expect(panel.locator('.ask textarea')).toBeVisible()
    await expect(panel.locator('.kaiWidget:visible')).toHaveCount(0)
    await expect(taskAnswer).not.toContainText(/Prüfen und vorbereiten|dringend|Einladungen prüfen/)
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 960 })
      await expect(taskLinks.first()).toBeInViewport()
      expect(await taskAnswer.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThan(
        2,
      )
      await panel.screenshot({
        path: info.outputPath('tasks' + width + '.png'),
        animations: 'disabled',
      })
    }
    await page.setViewportSize(original)
    const targetPath = await taskLinks.first().getAttribute('href')
    await taskLinks.first().click()
    await expect(panel.locator('.taskcard')).toHaveAttribute('data-path', targetPath!)
    await page.goto('/de/admin?assistant=1')
    await askKai('Welche Katzen auf Kreta haben momentan weniger als drei Paten?')
    await expect(panel.getByRole('heading', { name: 'Patenschaften · Kreta' })).toBeVisible()
    await expect(panel.locator('.activeStep.kaiWidget')).toHaveCount(0)
    await expect(panel.getByText('Katzenprofil ausgewählt')).toHaveCount(0)
    await expect(panel.locator('.taskcard .paper')).toHaveCSS(
      'background-color',
      'rgba(0, 0, 0, 0)',
    )
    await panel.getByRole('link', { name: 'Patenschaften ansehen' }).first().click()
    await expect(panel.getByText(/aktive und .* ehemalige Patinnen/)).toBeVisible()
    await sql`insert into animals(name,sex,"locationId",listed) select 'LunaPilot','w',id,true from locations where name in ('Chania','Peristeri')`
    await page.goto('/de/admin?assistant=1')
    await askKai('Wie viele Paten hat LunaPilot?')
    await expect(panel.getByRole('link', { name: /LunaPilot ·/ })).toHaveCount(2)
    await panel.getByRole('link', { name: 'LunaPilot · Peristeri' }).click()
    await expect(panel.getByRole('heading', { name: 'LunaPilot · Peristeri' })).toBeVisible()
    await page.goto('/de/admin?assistant=1')
    await askKai('Bereite für alle bisherigen Paten von LunaPilot eine persönliche Nachricht vor.')
    await expect(
      panel.getByText('Für welche Katze möchtest du die Nachricht vorbereiten?'),
    ).toBeVisible()
    await expect(panel.getByRole('link', { name: /LunaPilot ·/ })).toHaveCount(2)
    await panel.getByRole('link', { name: 'LunaPilot · Chania' }).click()
    await expect(panel.getByLabel('Nachricht als Vorlage')).toHaveValue(/LunaPilot/)
    await page.goto('/de/admin?assistant=1')
    await askKai('Galerie von Eros sortieren')
    await panel.getByRole('button', { name: /Eros · Chania/ }).click()
    await expect(gallery.getByRole('checkbox')).toHaveCount(0)
    await gallery.getByRole('button', { name: 'Foto 2 als Titelbild' }).click()
    await gallerySave.click()
    await expect(panel.locator('.taskcard')).toHaveAttribute('data-path', /step=review/)
    const [orderCheck] =
      await sql`select d.content->>'alt' cover,d.content->'gallery'->0->>'alt' as thumbnail,p.alt as live from animals a join profiles p on p."animalId"=a.id and p.current join profile_drafts d on d.animal=a.id where a.name='Eros'`
    expect(orderCheck).toMatchObject({
      cover: 'Testbild',
      thumbnail: 'Eros im Garten',
      live: 'Eros im Garten',
    })
    await page.goto('/de/admin?assistant=1')
    await askKai('Versende einen Newsletter zur Startseite')
    await expect(
      panel.getByText(/Diese Funktion ist leider noch nicht verfügbar.*Joshua/),
    ).toBeVisible()
    await expect(panel.getByText('Funktionen und Beispiele ansehen')).toBeVisible()
    let helpCalls = 0
    page.on('request', (req) => {
      if (req.url().includes('/api/admin/dialog')) helpCalls++
    })
    await askKai('welche funktionen sind verfügbar?')
    await expect(topics).toBeVisible()
    await expect(buttons).toHaveCount(6)
    const search = topics.getByRole('searchbox')
    await search.fill('Galerie')
    await expect(topics.getByText('Startseite gestalten')).toBeVisible()
    await expect(topics.getByText('Profil bearbeiten')).toBeVisible()
    await search.fill('keine Paten')
    const exampleQuestion = 'Welche Katzen auf Kreta haben keine Paten?'
    await topics.getByText(exampleQuestion, { exact: true }).click()
    await expect(request).toHaveValue(exampleQuestion)
    await request.press('Enter')
    await expect(panel.getByText('Öffentliche Profile ohne aktive Patenschaft.')).toBeVisible()
    await expect(panel.locator('.taskcard .paper a').first()).toBeVisible()
    await expect(panel.locator('.taskcard')).not.toContainText(
      /0 aktiv|Patenschaften ansehen|Dank vorbereiten/,
    )
    expect(helpCalls).toBe(0)
    await page.goto('/de/admin?assistant=1')
    await askKai('ich möchte das profil von eros löschen')
    await expect(panel.getByText(/Ich prüfe zuerst/)).toBeVisible()
    await askKai('komplett löschen')
    await askKai('das gesamte profil löschen')
    await panel.getByRole('button', { name: 'Profil ausblenden', exact: true }).click()
    await panel.getByRole('button', { name: /Eros · Chania/ }).click()
    const hide = panel.getByRole('region', { name: 'Profil ausblenden' })
    await expect(hide).toContainText('Bestehende Patenschaften')
    await expect(panel.locator('.sync')).toHaveText('Chat gespeichert')
    await page.reload()
    await hide.getByText('Ausblenden als Entwurf prüfen').click()
    await expect(panel.locator('.taskcard')).toHaveAttribute('data-path', /step=review/)
    expect(
      (
        await sql`select a.listed,d.content->>'listed' visibility,d.content->>'available' sponsorship from animals a join profile_drafts d on d.animal=a.id where a.name='Eros'`
      )[0],
    ).toMatchObject({ listed: true, visibility: 'false', sponsorship: 'false' })
    await page.goto('/de/admin?assistant=1')
    const erase = panel.getByRole('button', { name: 'Profil endgültig löschen', exact: true })
    const reviewDeletion = async (name: string) => {
      await askKai('Ich möchte das Profil von ' + name + ' löschen')
      await panel.getByText('Löschung prüfen', { exact: true }).click()
      await panel.getByRole('button', { name: new RegExp(name + ' ·') }).click()
      await expect(panel.getByRole('region', { name: 'Löschprüfung' })).toBeVisible()
    }
    await reviewDeletion('Lumi')
    const [lumi] = await sql`select id from animals where name='Lumi'`
    await sql`insert into payment_orders(request,payer,animal,method,rappen,locale) values(gen_random_uuid(),${person},${lumi.id},'TWINT',4500,'de')`
    await erase.click()
    await page.locator('dialog.decision button').last().click()
    await expect(panel.getByRole('alert').first()).toContainText('Zahlungsvorgang')
    await page.reload()
    await expect(panel.getByText('Löschung gesperrt')).toBeVisible()
    await expect(erase).toHaveCount(0)
    await page.goto('/de/admin/katzen/' + animal + '?step=delete&assistant=1')
    await expect(panel.getByText('Löschung gesperrt')).toBeVisible()
    await page.goto('/de/admin?assistant=1')
    await reviewDeletion('Eros')
    const [eros] =
      await sql`select a.id,p.id revision,d.version from animals a join profiles p on p."animalId"=a.id and p.current join profile_drafts d on d.animal=a.id where a.name='Eros'`
    const action = '/de/admin/katzen/' + eros.id + '?/erase'
    const payload = { animal: eros.id, draft: eros.version, revision: eros.revision }
    expect(
      (
        await page.request.post(action, {
          headers: { Origin: new URL(page.url()).origin, Accept: 'text/html' },
          form: payload,
        })
      ).status(),
    ).toBe(400)
    expect(
      (
        await page.request.post(action, {
          headers: { Origin: new URL(page.url()).origin, Accept: 'text/html' },
          form: { ...payload, revision: crypto.randomUUID(), confirm: 'erase' },
        })
      ).status(),
    ).toBe(409)
    await expect(
      sql`delete from profile_publications where revision=${eros.revision}`,
    ).rejects.toThrow('Immutable')
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 960 })
      await erase.click()
      const decision = page.locator('dialog.decision')
      await expect(decision).toContainText('Eros · Chania')
      await expect(decision).toBeInViewport()
      await page.screenshot({
        path: info.outputPath('erase' + width + '.png'),
        animations: 'disabled',
      })
      await decision.getByText('Abbrechen').click()
    }
    expect(await sql`select from animals where id=${eros.id}`).toHaveLength(1)
    await erase.click()
    await page.locator('dialog.decision button').last().click()
    await expect(panel.getByText('Das Profil wurde endgültig gelöscht.')).toBeVisible()
    expect(
      await sql`select from animals where id=${eros.id} union all select from profiles where "animalId"=${eros.id} union all select from profile_assets where animal=${eros.id} union all select from profile_drafts where animal=${eros.id}`,
    ).toHaveLength(0)
    expect(
      await sql`select from audit where action='profile-deleted' and target=${eros.id}`,
    ).toHaveLength(1)
    expect((await page.request.get('/api/media/' + eros.revision)).status()).toBe(404)
    const cleanup = await sql`select operation from jobs where kind='erase-photo'`
    expect(cleanup.length).toBeGreaterThanOrEqual(5)
    for (const job of cleanup) await media.erasePhoto(job.operation)
    await expect(media.read(eros.revision + '/1', 480, false)).rejects.toThrow()
    await page.setViewportSize(original)
    await page.goto('/de/admin?assistant=1')
    const first = 'Ich möchte die Aktion Winter nicht mehr auf der Website'
    const question = 'Meinst du die komplette Aktion?'
    await page.route(
      '**/api/admin/dialog',
      (route) =>
        route.fulfill({
          json: { intent: 'clarify', question, subject: '', section: '', edits: [] },
        }),
      { times: 1 },
    )
    await askKai(first)
    await expect(panel.getByText(question)).toBeVisible()
    await askKai('den ganzen beitrag')
    const back = panel.getByRole('button', { name: /Zurück zum Gespräch/ })
    await expect(panel.locator('.fund').first()).toBeVisible()
    await expect(panel.locator('.finance')).toHaveCount(0)
    await expect(panel).toContainText(first)
    await expect(panel).toContainText(question)
    await expect(panel).toContainText('den ganzen beitrag')
    await expect(panel.locator('.sync')).toHaveText('Chat gespeichert')
    await page.reload()
    for (const width of [1440, 768, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 960 })
      await expect(back).toBeInViewport()
      await expect(panel.locator('.fund').first()).toBeVisible()
      expect(
        await panel.locator('.taskcard').evaluate((n) => n.scrollWidth - n.clientWidth),
      ).toBeLessThan(2)
      await panel.screenshot({
        path: info.outputPath('manage' + width + '.png'),
        animations: 'disabled',
      })
    }
    await panel.locator('.fund').filter({ hasText: 'Warme Plätze' }).click()
    await panel.getByRole('button', { name: 'Aktion abschliessen' }).click()
    await page.locator('dialog.decision').getByText('Abbrechen').click()
    expect((await sql`select open from campaigns where slug='winter'`)[0].open).toBe(true)
    await back.click()
    await expect(request).toBeFocused()
    await expect(panel).toContainText(first)
    await askKai('Zahlung prüfen')
    await expect(panel.locator('.finance')).toBeVisible()
    await back.click()
    await expect(panel).toContainText(question)
    await askKai('den ganzen beitrag')
    await panel.getByRole('button', { name: 'Spendenaktion', exact: true }).click()
    await expect(panel.locator('.fund').first()).toBeVisible()
    await back.click()
    const campaignId = crypto.randomUUID()
    const created = await page.request.post('/de/admin/aktionen/neu?/save', {
      form: {
        id: campaignId,
        version: '',
        title: 'Testaktion Entwurf',
        purpose: 'Test',
        day: '2032-03-28',
        target: '100',
      },
      headers: { Origin: new URL(page.url()).origin, Accept: 'text/html' },
      maxRedirects: 0,
    })
    expect(created.status()).toBe(303)
    await askKai('Bitte lösche die Aktion Testaktion Entwurf')
    await panel.locator('.fund').filter({ hasText: 'Testaktion Entwurf' }).click()
    const discardCampaign = panel.getByRole('button', { name: 'Entwurf verwerfen' })
    await discardCampaign.click()
    await page.locator('dialog.decision').getByText('Abbrechen').click()
    expect(await sql`select from kai_campaigns where campaign=${campaignId}`).toHaveLength(1)
    await discardCampaign.click()
    await page.locator('dialog.decision').getByText('Entwurf verwerfen', { exact: true }).click()
    await expect(panel.getByText('✓ Entwurf verworfen')).toBeVisible()
    expect(await sql`select from kai_campaigns where campaign=${campaignId}`).toHaveLength(0)
    await page.setViewportSize(original)
    const iconCat = crypto.randomUUID()
    const savedIcon = await page.request.post('/de/admin/katzen/neu?/save', {
      headers: { Origin: new URL(page.url()).origin, Accept: 'text/html' },
      maxRedirects: 0,
      form: {
        id: iconCat,
        name: 'Test Mauzi',
        location: 'Chania',
        sex: 'unknown',
        birth: '',
        personality: 'Freundlich',
        story: 'Testprofil ohne Foto',
        alt: '',
        caption: '',
        listed: 'on',
        'en-story': 'Test profile',
      },
    })
    expect(savedIcon.status()).toBe(303)
    await page.goto('/de/admin/katzen/' + iconCat + '?step=review&assistant=1')
    await expect(panel.getByText(/KatzenHerz-Symbol/)).toBeVisible()
    await expect(panel.locator('.missing')).toHaveCount(0)
    await panel.locator('form[action="?/review"] input[type=checkbox]').check()
    await panel.getByText('Zur Freigabe', { exact: true }).click()
    await panel.getByText('Profil freigeben', { exact: true }).click()
    await expect
      .poll(async () => (await sql`select from animals where id=${iconCat}`).length)
      .toBe(1)
    await page.goto('/de/katzen/' + iconCat)
    await page.locator('article .picture img').evaluate((img: HTMLImageElement) => img.decode())
    await open('auswahl')
    await work.getByText('Standort hinzufügen').click()
    await work.locator('input[name=value]').fill('Testort')
    await work.getByText('Dauerhaft hinzufügen').click()
    await expect(work.locator('select[name=prior]')).toHaveValue('Testort')
    await work.getByLabel('Neue Schreibweise').fill('Chania')
    await work.getByText('Liste ändern').click()
    await page.locator('dialog.decision button').last().click()
    await expect(work.getByRole('alert')).toContainText('Zusammenführen')
    await work.getByLabel('Neue Schreibweise').fill('TestOrt')
    await work.getByText('Liste ändern').click()
    await page.locator('dialog.decision button').last().click()
    await expect(work).toContainText('Testort → TestOrt')
    await work.getByText('Zurück zur Auswahlliste').click()
    await work.getByText('Persönlichkeit', { exact: true }).click()
    await expect(work.getByText('Persönlichkeit hinzufügen')).toBeVisible()
    await expect(panel.getByText('Hier sind die passenden Einträge.')).toHaveCount(0)
    await work.locator('[name=prior]').selectOption({ label: 'Freundlich' })
    await work.getByText('Verwendung prüfen').click()
    await work.locator('[name=replacement]').fill('Freundlich und sanft')
    await work.getByText('Liste ändern').click()
    await expect(page.locator('dialog.decision')).toContainText('Freundlich und sanft')
    await page.getByRole('button', { name: 'Für alle freigeben' }).click()
    await expect(work).toContainText('Freundlich → Freundlich und sanft')
    const updated = work.locator('article').filter({ hasText: 'Test Mauzi' })
    await expect(updated).toContainText('Aktualisiert')
    await expect(work.getByText('Änderung entwerfen')).toHaveCount(0)
    const published = await page.context().newPage()
    await published.goto('/de/katzen/' + iconCat)
    await expect(published.locator('article.detail')).toContainText('Freundlich und sanft')
    await published.close()
    await updated.getByText('Profil ansehen').click()
    await expect(panel.locator('[name=personality]')).toHaveValue('Freundlich und sanft')
    await panel.getByText('Zurück zu den betroffenen Profilen').click()
    await expect(work).toContainText('Freundlich → Freundlich und sanft')
    await open('medien')
    await work.locator('.libraryItem').filter({ hasText: 'Fixture Photo' }).click()
    await pick('target', 'Fixture Target')
    await work.locator('[name=alt]').fill('Testbild')
    await work.getByRole('checkbox').check()
    await work.getByText('Foto im Entwurf verwenden').click()
    await page.locator('dialog.decision button').last().click()
    await expect(panel.locator('[name=title]')).toHaveValue('Fixture Target')
    expect(
      await sql`select from story_revisions where previous=${dest.version} and checksum=${photo.checksum} and published is null`,
    ).toHaveLength(1)
    const example = crypto.randomUUID()
    await sql`insert into story_revisions(entry,author,content)values(${example},${id},${sql.json({ ...story, title: 'Fixture Translation' })})`
    await open('sprachen')
    const row = work.locator('article').filter({ hasText: 'Fixture Translation' })
    await row.getByLabel('Version anzeigen').click()
    await expect(row.locator('[popover] code')).toHaveText(/^[0-9a-f-]{36}$/)
    await page.context().grantPermissions(['clipboard-write', 'clipboard-read'])
    const copied = await row.locator('[popover] code').textContent()
    await row.getByText('Kopieren').click()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(copied)
    await page.keyboard.press('Escape')
    await row.getByText('Übersetzen', { exact: true }).click()
    await expect(row.locator('[aria-busy=true]')).toBeVisible()
    await row.getByText('Prüfen und veröffentlichen').click()
    await expect(panel.locator('[name=en-story]')).toHaveValue('en Eine Testgeschichte')
    await panel.getByRole('button', { name: 'Entwurf speichern und prüfen' }).click()
    await panel.locator('form[action="?/review"] input[type=checkbox]').check()
    await panel.locator('form[action="?/review"] button').last().click()
    expect(await sql`select from published_stories where entry=${example}`).toHaveLength(0)
    await panel.getByText('Geschichte veröffentlichen').click()
    await expect(panel.getByText('Ergebnis ansehen')).toBeVisible()
    await panel.getByText('Zurück zur Übersetzungsliste').click()
    await expect(work).toBeVisible()
    await expect(work).not.toContainText('Fixture Translation')
    expect(
      (await sql`select content from published_stories where entry=${example}`)[0].content
        .translations.en.story,
    ).toBe('en Eine Testgeschichte')
    await page.goto('/de/admin/instagram?assistant=1')
    await panel.getByText('Manuell hochladen').click()
    await panel.locator('[name=file]').setInputFiles('static/photos/cali.webp')
    await panel.locator('[name=caption]').fill('Testaufnahme Chania')
    await panel.getByText('Zur Zuordnung übernehmen').click()
    await expect(panel.getByText('„Testaufnahme Chania“')).toBeVisible()
    await expect
      .poll(() =>
        panel
          .locator('img[src*="/api/admin/instagram/"]')
          .first()
          .evaluate((el: HTMLImageElement) => el.naturalWidth),
      )
      .toBeGreaterThan(0)
    await page.goto('/de/admin?assistant=1')
    await panel.getByText('Alle Aufgabenbereiche').click()
    await topics.getByRole('searchbox').fill('Posteingang')
    await topics.getByText('Privat antworten').click()
    await expect(panel.getByRole('heading', { name: 'Privater Posteingang' })).toBeVisible()
    await page.goto('/de/admin/katzen/neu?assistant=1')
    const answer = panel.getByLabel('Deine Antwort im Chat')
    await answer.fill('Lumi')
    await answer.press('Enter')
    await expect(panel.getByText('Welchen Ort soll ich angeben?')).toBeVisible()
    await panel.getByRole('button', { name: 'Alle Angaben bearbeiten' }).click()
    await expect(panel.locator('.inlineEditor [data-mirror=name]')).toHaveValue('Lumi')
    await expect(panel.getByText('Bisheriger Chat')).toBeVisible()
    await panel.locator('.inlineEditor .missing').click()
    await expect(panel.locator('.inlineEditor details[open]')).toHaveCount(1)
  } finally {
    await sql.end()
    operator('revoke', Buffer.from(key.credentialId, 'base64').toString('base64url'))
  }
})
