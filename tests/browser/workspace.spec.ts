import { expandSections } from './journeys/sections'
import { inspectLayout, inspectRoutes } from './journeys/responsive'
import { test, expect, type Page, webkit } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { login } from './login'
function operator(...args: string[]) {
  if (!process.env.DATABASE_URL?.match(/\/kh_test_[a-f0-9]{32}$/)) throw Error('Use pnpm e2e')
  execFileSync('pnpm', ['editor', ...args], { stdio: 'pipe' })
}
async function begin(page: Page) {
  await page.goto('/de/anmelden')
  await login(page, 'editor@example.test')
  await page.getByText('Gerät einrichten').click()
  return page.locator('code').innerText()
}
async function register(page: Page) {
  await page.getByText('Schlüssel registrieren').click()
  await expect(page.getByRole('status')).toContainText('Registriert')
}
async function verify(page: Page) {
  await page.getByText('Mit Sicherheitsschlüssel bestätigen').click()
  await expect(page).toHaveURL(/\/de\/admin$/)
}
async function device(page: Page) {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('WebAuthn.enable')
  const { authenticatorId } = await cdp.send('WebAuthn.addVirtualAuthenticator', {
    options: {
      protocol: 'ctap2',
      transport: 'internal',
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  })
  return async () => (await cdp.send('WebAuthn.getCredentials', { authenticatorId })).credentials[0]
}

// Optional real-time recordings with the same disposable accounts as the screenshots.
async function recordTabs(page: Page, editor: boolean) {
  if (!process.env.KH_TAB_CAPTURE) return
  const viewport = editor ? { width: 1440, height: 960 } : { width: 390, height: 844 }
  const browser = page.context().browser()!
  const context = await browser.newContext({
    viewport,
    baseURL: new URL(page.url()).origin,
    recordVideo: { dir: '.local', size: viewport },
  })
  const demo = await context.newPage()
  const video = demo.video()!
  // Pause for the viewer between actions, leaving real animation timing unchanged.
  const hold = () => demo.waitForTimeout(780)
  try {
    await context.addCookies(await page.context().cookies())
    await demo.goto(editor ? '/de/admin' : '/de/mein-bereich')
    await demo.locator('html[data-hydrated=true]').waitFor()
    await hold()
    if (editor) {
      const nav = demo.locator('.workspace > nav')
      for (const path of ['inhalte', 'verlauf']) {
        await nav.locator('a[href$="/' + path + '"]').click()
        await hold()
      }
      await demo.locator('.views a').last().click()
      await hold()
      await demo.locator('.launcher').click()
      await hold()
      for (const index of [1, 3, 0]) {
        await demo.locator('.tabs button').nth(index).click()
        await hold()
      }
    } else {
      for (const index of [1, 2, 3, 0]) {
        await demo.locator('.member nav a').nth(index).click()
        await hold()
      }
      await demo.locator('header nav a.cats').click()
      await hold()
      await demo.locator('main a[id^="cat-"]').first().click()
      await hold()
      await demo.locator('main a.back').click()
      await hold()
    }
  } finally {
    await context.close()
  }
  await video.saveAs('.local/workspace-evidence/tabs-' + viewport.width + '.webm')
  await video.delete()
}

// Observe the actual Web Animations calls, independent of browser timing in CI.
async function watchTabs(page: Page) {
  await page.evaluate(() => {
    const animate = Element.prototype.animate
    Element.prototype.animate = function (frames, options) {
      const animation = animate.call(this, frames, options)
      if (animation.id === 'page-content') {
        document.documentElement.dataset.entry =
          this.id || (this.hasAttribute('data-tab-content') ? 'panel' : 'unexpected')
      }
      if (animation.id.startsWith('tab-') || animation.id === 'page-content')
        document.documentElement.dataset.motion =
          (document.documentElement.dataset.motion ?? '') + animation.id + ' '
      return animation
    }
  })
}
async function expectEntry(page: Page, target: 'main' | 'panel') {
  const html = page.locator('html')
  await expect(html).toHaveAttribute('data-entry', target)
  await html.evaluate((el) => delete el.dataset.entry)
}
async function expectMotion(page: Page, route = false) {
  const html = page.locator('html')
  await expect(html).toHaveAttribute('data-motion', /tab-indicator/)
  await expect(html).toHaveAttribute('data-motion', route ? /page-content/ : /tab-content/)
  await expect(page.locator('.tab-marker')).toHaveCount(0)
  await html.evaluate((el) => delete el.dataset.motion)
}
test('workspace navigation animates once and respects reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 960 })
  await page.goto('/de/katzen')
  await page.locator('html[data-hydrated=true]').waitFor()
  await watchTabs(page)
  const nav = page.locator('header nav')
  await nav.locator('a[href="/de/aktuelles"]').click()
  await expectMotion(page, true)
  await expectEntry(page, 'main')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await nav.locator('a[href="/de/katzen"]').click()
  await expect(page).toHaveURL(/\/de\/katzen$/)
  await expect(page.locator('html')).not.toHaveAttribute('data-motion', /tab-|page-content/)
})

test('profile navigation and Back transition without moving focus or replaying filters', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/de/katzen')
  await page.locator('html[data-hydrated=true]').waitFor()
  await watchTabs(page)
  await page.selectOption('[name=order]', 'az')
  await page.waitForURL(/order=az/)
  await expect(page.locator('html')).not.toHaveAttribute('data-entry')
  await expect(page).toHaveTitle('Unsere Katzen · KatzenHerz')
  const cat = page.locator('main a[id^="cat-"]').first()
  await cat.click()
  await expectEntry(page, 'main')
  await page.goBack()
  await expectEntry(page, 'main')
  await expect(page).toHaveTitle('Unsere Katzen · KatzenHerz')
  await expect(cat).toBeFocused()
  await expect(page.locator('[name=order]')).toHaveValue('az')
  await cat.click()
  await expectEntry(page, 'main')
  await page.locator('main a.back').click()
  await expectEntry(page, 'main')
  await expect(cat).toBeInViewport()
})

test('workspace', async ({ page, browserName }) => {
  test.setTimeout(process.env.KH_RESPONSIVE ? 210000 : 90000)
  async function capture(name: string, target: Page = page) {
    for (const width of [1440, 390]) {
      await target.setViewportSize({ width, height: width === 390 ? 844 : 960 })
      await target.evaluate(() => document.fonts.ready)
      if (process.env.KH_WORKSPACE_CAPTURE)
        await target.evaluate(async () => {
          await Promise.allSettled(
            document
              .getAnimations()
              .filter((a) => a.effect?.getTiming().iterations !== Infinity)
              .map((a) => a.finished),
          )
        })
      if (name === 'proposal' || name === 'summary')
        await expect
          .poll(() =>
            target
              .locator('#assistant .messages')
              .evaluate((n) => n.scrollHeight - n.clientHeight - n.scrollTop),
          )
          .toBeLessThan(2)
      if (name === 'assistant') {
        const start = target.locator('#assistant .body')
        await expect(start.locator('.task')).toHaveCount(0)
        await expect(start).not.toContainText('Weitermachen ·')
        await expect(start.locator('.suggestions button')).toHaveCount(4)
        await expect(start.getByText('Alle Aufgabenbereiche')).toBeInViewport({ ratio: 1 })
        expect(await start.evaluate((node) => node.scrollHeight - node.clientHeight)).toBe(0)
        await expect(target.locator('#assistant .ask button')).toHaveCount(1)
        await expect(target.locator('#assistant .ask button')).toHaveAccessibleName('Senden')
      }
      if (name === 'assistant' || name === 'proposal') {
        const selectors = name === 'assistant' ? ['.prompt'] : ['.bubble', '.me']
        for (const selector of selectors) {
          const gaps = await target.locator('#assistant ' + selector).evaluateAll((nodes) =>
            nodes.map((node) => {
              const row = node.parentElement!
              const style = getComputedStyle(row)
              const left = row.getBoundingClientRect().left + parseFloat(style.paddingLeft)
              const width =
                row.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
              const box = node.getBoundingClientRect()
              return node.matches('.me')
                ? (box.left - left) / width
                : (left + width - box.right) / width
            }),
          )
          expect(gaps.length).toBeGreaterThan(0)
          expect(Math.min(...gaps)).toBeGreaterThan(0.15)
        }
        if (process.env.KH_BUBBLE_CAPTURE)
          await target
            .locator('#assistant')
            .screenshot({ path: '.local/' + name + width + '.png', animations: 'disabled' })
      }
      if (name === 'recent' && width === 390)
        await target
          .getByRole('heading', { name: 'Zuletzt passiert' })
          .evaluate((node) => node.scrollIntoView({ block: 'start', behavior: 'instant' }))
      if (process.env.KH_WORKSPACE_CAPTURE)
        await target.screenshot({
          path:
            '.local/workspace-evidence/' +
            (process.env.BASELINE ? 'before' : 'after') +
            '-' +
            browserName +
            '-' +
            name +
            '-' +
            width +
            '.png',
        })
    }
  }
  await page.goto('/de/anmelden')
  await login(page, crypto.randomUUID() + '@example.test')
  await expect(page).toHaveURL(/mein-bereich$/)
  await expect(page.getByRole('link', { name: 'Mein Bereich, angemeldet' })).toHaveAttribute(
    'href',
    '/de/mein-bereich',
  )
  await expect(page.locator('header a[href*="/admin"]')).toHaveCount(0)
  await expect(page.locator('main nav a')).toHaveCount(5)
  await capture('member')
  if (browserName === 'chromium') await recordTabs(page, false)
  await watchTabs(page)
  const account = page.locator('.member nav a').nth(3)
  await account.press('Enter')
  await expect(account).toHaveAttribute('aria-current', 'page')
  await expect(account).toBeFocused()
  await expectMotion(page, true)
  await expectEntry(page, 'panel')
  await page.locator('.form-section > summary').first().click()
  await expect(page.locator('[name=displayName]')).toBeEditable()
  await page.locator('.member nav a').nth(2).click()
  await page.locator('.archive-link').click()
  await expect(page).toHaveURL(/mein-bereich\/bescheinigungen$/)
  await expectEntry(page, 'panel')
  for (const lang of ['el', 'de-CH', 'en', 'de']) {
    await page.goto('/' + lang + '/mein-bereich')
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 844 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    }
  }

  if (browserName !== 'chromium') return
  await page.goto('/de/anmelden')
  await page.locator('[name=logout]').click()
  await page.waitForURL('**/de')
  const reader = await page.context().browser()!.newPage()
  const animal = '00000000-0000-4000-8000-000000000011'
  await reader.goto('/de/patenschaft/' + animal)
  await login(reader, crypto.randomUUID() + '@example.test')
  await reader.getByLabel('PayPal').check()
  await reader.locator('[name=consent]').check()
  await reader.getByText('Weiter →').click()
  const id = await reader.locator('code').innerText()
  execFileSync('pnpm', ['provider', id, 'paid'], { stdio: 'pipe' })
  const credential = await device(page)
  operator('enrol', await begin(page))
  await register(page)
  await verify(page)
  await page.setViewportSize({ width: 1440, height: 960 })
  await page.goto('/de')
  await expect(page.locator('header a').filter({ hasText: 'Redaktion' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Mein Bereich, angemeldet' })).toHaveAttribute(
    'href',
    '/de/admin',
  )
  await page.getByRole('link', { name: 'Mein Bereich, angemeldet' }).click()
  await expect(page).toHaveURL(/\/de\/admin$/)
  await page.goto('/admin/inhalte')
  await expect(page.locator('nav[aria-label="Redaktion"] a[href="/admin"]')).toHaveCount(1)
  await page.goto('/launch')
  await expect(page).toHaveURL(/\/admin\?assistant=1$/)
  await expect(page.locator('#assistant')).toBeVisible()
  await page.goto('/admin/werkstatt/sprachen?assistant=1')
  await expect(
    page
      .locator('#assistant')
      .getByRole('region', { name: 'Aufgabe in Kai' })
      .getByRole('heading', { name: 'Übersetzungen prüfen', exact: true }),
  ).toBeVisible()
  await page.goto('/de/admin')
  await inspectLayout(page, 'admin')
  await capture('admin')
  await recordTabs(page, true)
  const safari = await webkit.launch()
  try {
    const mobile = await safari.newPage({
      baseURL: new URL(page.url()).origin,
      hasTouch: true,
      viewport: { width: 390, height: 844 },
      reducedMotion: 'reduce',
    })
    mobile.setDefaultTimeout(9000)
    await mobile.context().addCookies(await page.context().cookies())
    await mobile.goto('/de')
    await expect(mobile.locator('header a').filter({ hasText: 'Redaktion' })).toHaveCount(0)
    await expect(mobile.getByRole('link', { name: 'Mein Bereich, angemeldet' })).toHaveAttribute(
      'href',
      '/de/admin',
    )
    await mobile.getByRole('link', { name: 'Mein Bereich, angemeldet' }).click()
    await expect(mobile).toHaveURL(/\/de\/admin$/)
    await expect(mobile).toHaveTitle('Heute · KatzenHerz Redaktion')
    await expect(mobile.locator('.recent').filter({ hasText: 'Anmeldung bestätigt' })).toHaveCount(
      0,
    )
    await mobile.getByRole('link', { name: 'Zum Verlauf', exact: true }).click()
    await mobile.locator('.activity').filter({ hasText: 'Anmeldung bestätigt' }).first().click()
    await expect(mobile).toHaveTitle('Verlauf · KatzenHerz Redaktion')
    await expect(mobile.locator('.highlight')).toContainText('Anmeldung bestätigt')
    await mobile.getByText('Alle Aktivitäten', { exact: true }).click()
    await expect(mobile.locator('.activity').first()).toBeVisible()
    await mobile.goto('/de/admin')
    await mobile.locator('html[data-hydrated=true]').waitFor()
    const launcher = mobile.getByRole('button', { name: /^Kai \(介\) öffnen/ })
    await expect(launcher).toContainText('Kai (介)')
    if (process.env.KH_KAI_CAPTURE) await launcher.screenshot({ path: '.local/kai-button.png' })
    await launcher.click()
    await expect(mobile.getByRole('dialog', { name: 'Kai (介)', exact: true })).toBeVisible()
    await expect(mobile.locator('#assistant .cap')).toContainText('Kai (介)')
    if (process.env.KH_KAI_CAPTURE)
      await mobile.screenshot({ path: '.local/kai390.png', animations: 'disabled' })
    await expect(mobile.locator('#assistant .greeting')).toHaveText(
      'Meow! Ich bin Kai, dein KatzenHerz-Assistent. Was machen wir heute?',
    )
    const kai = mobile.getByRole('button', { name: 'Kai (介)', exact: true })
    await kai.tap()
    await expect(mobile.getByRole('tooltip')).toContainText('Hilfe, Unterstützung und Vermittlung')
    await expect(mobile.getByRole('tooltip')).toBeInViewport({ ratio: 1 })
    if (process.env.KH_KAI_CAPTURE)
      await mobile.screenshot({ path: '.local/kai-tip.png', animations: 'disabled' })
    await mobile.locator('#assistant .greeting').tap()
    const help = mobile.getByRole('button', { name: 'Hinweise zu OpenAI' })
    const tip = mobile.getByRole('tooltip')
    await expect(tip).toBeHidden()
    await help.tap()
    await expect(tip).toBeInViewport({ ratio: 1 })
    await expect(tip).toHaveText(
      'OpenAI hilft beim Schreiben, Prüfen und Übersetzen · kostenpflichtig. Keine persönlichen Angaben.',
    )
    if (process.env.KH_BUBBLE_CAPTURE)
      await mobile.locator('#assistant').screenshot({ path: '.local/help390.png' })
    await mobile.locator('#assistant .greeting').tap()
    await expect(tip).toBeHidden()
    await watchTabs(mobile)
    await mobile.locator('.tabs button').nth(1).click()
    await mobile.locator('.tabs button').first().click()
    await expect(mobile.locator('html')).not.toHaveAttribute('data-motion', /tab-/)
    await mobile.goBack()
    await expect(mobile.locator('#assistant')).toBeHidden()
    await mobile.locator('.launcher').click()
    const mobilePanel = mobile.locator('#assistant')
    const request = mobilePanel.getByLabel('Aufgabe', { exact: true })
    await request.fill('ich möchte die katze nino updaten')
    await request.press('Enter')
    await expect(mobilePanel.getByRole('heading', { name: 'Profil bearbeiten' })).toBeVisible()
    await mobilePanel.getByRole('button', { name: /Nino · Patras/ }).tap()
    await expect(mobilePanel.locator('[name=name]')).toHaveValue('Nino')
    await expect(mobilePanel.getByText('Was möchtest du ändern?')).toBeVisible()
    await mobilePanel.getByRole('button', { name: 'Start', exact: true }).click()
    await mobile.getByText('Katze anlegen').click()
    await expect(mobile.getByText('Wie heisst die Katze?')).toBeVisible()
    await expect(mobilePanel.getByText('Überspringen')).toHaveCount(0)
    await expect(mobilePanel.getByText('Angabe ändern')).toHaveCount(0)
    await expect(mobilePanel.getByText('Als Entwurf sichern')).toHaveCount(0)
    await mobile.getByLabel('Deine Antwort im Chat').fill('Luna')
    await mobile.getByLabel('Antwort übernehmen').click()
    await expect(mobile.getByText('Welchen Ort soll ich angeben?')).toBeVisible()
    const reply = mobile.getByLabel('Deine Antwort im Chat')
    const saved = mobile.locator('#assistant .sync')
    await reply.fill('Chan')
    await expect(saved).toHaveText('Chat gespeichert')
    await mobile.reload()
    await expect(reply).toHaveValue('Chan')
    await expect(mobilePanel.locator('.receipt').last()).toContainText('Angabe übernommen')
    await expect(mobile.getByText('Welchen Ort soll ich angeben?')).toBeVisible()
    await reply.fill('Chania')
    await reply.press('Enter')
    await expect(mobile.getByText('Was möchtest du erzählen?')).toBeVisible()
    await expect(mobile.locator('#assistant [name=name]')).toHaveValue('Luna')
    await expect(mobile.locator('#assistant [name=location]')).toHaveValue('Chania')
    await expect(mobile.getByText('Vorschlag übernehmen')).toHaveCount(0)
    await expect(mobilePanel.getByText('Überspringen')).toHaveCount(0)
    await reply.fill('Sie spielt im Hof')
    await reply.press('Enter')
    await expect(mobile.locator('.me').last()).toHaveText('Sie spielt im Hof')
    await expect(mobile.getByLabel('Kai antwortet')).toBeVisible()
    await expect(mobile.getByText('Luna spielt im Hof in Chania.')).toBeVisible()
    await expect(saved).toHaveText('Chat gespeichert')
    await mobile.reload()
    await expect(mobile.getByText('Luna spielt im Hof in Chania.')).toBeVisible()
    await mobile.getByLabel('Minimieren').click()
    await mobile.locator('.launcher').click()
    await reply.fill('Kürzer bitte')
    await reply.press('Enter')
    await expect(mobile.locator('.bubble p').filter({ hasText: 'Luna spielt.' })).toBeVisible()
    await mobile.getByText('Vorschlag übernehmen').click()
    await expect(mobile.locator('#assistant [name=name]')).toHaveValue('Luna')
    await expect(mobile.locator('#assistant [name=location]')).toHaveValue('Chania')
    await expect(mobile.locator('#assistant [name=story]')).toHaveValue('Luna spielt.')
    await expect(mobile.getByText('Möchtest du ein Foto hinzufügen?')).toBeVisible()
    await mobile.getByRole('button', { name: 'Start', exact: true }).click()
    await mobile.getByRole('button', { name: 'Katze anlegen', exact: true }).click()
    await mobile.getByText('Im Verlauf behalten und wechseln').click()
    // Switching waits for the previous chat to flush before replacing the reply field.
    await expect(mobile.getByText('Wie heisst die Katze?')).toBeVisible()
    await reply.fill('Milotto')
    await reply.press('Enter')
    await expect(mobile.getByText('Welchen Ort soll ich angeben?')).toBeVisible()
    await expect(saved).toHaveText('Chat gespeichert')
    await mobile.getByRole('button', { name: 'Chats', exact: true }).click()
    await expect(mobile.locator('.journal')).toContainText('Milotto')
    await expect(mobile.getByRole('list', { name: 'Offene Chats' })).toContainText('Milotto')
    await mobile.getByRole('button', { name: /^Abgeschlossen/ }).click()
    await expect(mobile.locator('.journal')).not.toContainText('Milotto')
    await mobile.getByRole('button', { name: /^Fortsetzen/ }).click()
    for (const width of [320, 390, 1440]) {
      await mobile.setViewportSize({ width, height: width === 1440 ? 960 : 844 })
      const journal = mobile.locator('.journal')
      expect(await journal.evaluate((n) => n.scrollWidth - n.clientWidth)).toBeLessThanOrEqual(1)
      const row = journal.locator('li').filter({ hasText: 'Milotto' })
      expect((await row.boundingBox())!.height).toBeLessThan(60)
      expect((await row.locator('.remove').boundingBox())!.height).toBeGreaterThanOrEqual(44)
      if (process.env.KH_DETAIL_CAPTURE)
        await mobile.screenshot({ path: '.local/ongoing' + width + '.png' })
    }
    await capture('chats', mobile)
    const remove = mobile.getByRole('button', { name: /Chat löschen · .*Milotto/ })
    const decision = mobile.locator('dialog.decision')
    const nativeDialogs: string[] = []
    mobile.on('dialog', async (dialog) => {
      nativeDialogs.push(dialog.type())
      await dialog.dismiss()
    })
    for (const width of [1440, 390]) {
      await mobile.setViewportSize({ width, height: width === 390 ? 844 : 960 })
      await remove.click()
      await expect(decision).toContainText('Milotto')
      await expect(decision.getByText('Abbrechen')).toBeFocused()
      const anchor = (await remove.boundingBox())!
      const box = (await decision.boundingBox())!
      expect(
        Math.min(
          Math.abs(box.y - anchor.y - anchor.height),
          Math.abs(anchor.y - box.y - box.height),
        ),
      ).toBeLessThan(10)
      if (process.env.KH_DETAIL_CAPTURE)
        await mobile.screenshot({ path: '.local/delete-chat' + width + '.png' })
      await decision.getByText('Abbrechen').click()
      await expect(remove).toBeFocused()
    }
    await remove.click()
    await decision.getByText('Löschen', { exact: true }).click()
    await expect(remove).toHaveCount(0)
    expect(nativeDialogs).toEqual([])
    await mobile.setViewportSize({ width: 390, height: 844 })
    await mobile.locator('.journal .line').filter({ hasText: 'Luna · Chania' }).first().click()
    await expect(mobile.getByText('Möchtest du ein Foto hinzufügen?')).toBeVisible()
    await expect(mobile.locator('#assistant [name=story]')).toHaveValue('Luna spielt.')
    const skip = mobilePanel.getByRole('button', { name: 'Überspringen' })
    await expect(skip).toHaveCSS('border-top-width', '0px')
    await skip.click()
    await expect(mobilePanel.getByText('Soll das Profil öffentlich sichtbar sein?')).toBeVisible()
    await mobilePanel.getByRole('button', { name: 'Ja', exact: true }).click()
    await mobilePanel.getByRole('button', { name: 'Nein', exact: true }).click()
    await expect(mobilePanel.getByText('Deine Zusammenfassung')).toBeVisible()
    await expect(mobilePanel.locator('.summary .intro p').first()).toHaveCSS(
      'white-space',
      'normal',
    )
    await mobilePanel.locator('.summary').scrollIntoViewIfNeeded()
    await mobilePanel.screenshot({ path: '.local/workflow-summary.png', animations: 'disabled' })
    await mobile.getByText('Felder im Detail').click()
    await expect(mobile.getByText('Bitte Identität prüfen.', { exact: false })).toBeVisible()
    const detailForm = mobile.locator('.manual')
    await expect(detailForm.getByRole('heading', { name: 'Steckbrief' })).toBeVisible()
    for (const width of [1440, 390, 320]) {
      await mobile.setViewportSize({ width, height: width === 1440 ? 960 : 844 })
      await expect
        .poll(() => mobile.locator('.taskcard').evaluate((n) => n.scrollWidth - n.clientWidth))
        .toBeLessThanOrEqual(1)
      if (process.env.KH_DETAIL_CAPTURE)
        await mobile.screenshot({ path: '.local/fields' + width + '.png', animations: 'disabled' })
    }
    await mobile.setViewportSize({ width: 390, height: 844 })
    await detailForm.getByLabel('Zum Abschnitt').selectOption({ label: 'Profiltext' })
    await expect(detailForm.getByRole('heading', { name: 'Profiltext' })).toBeFocused()
    await expect(detailForm.getByRole('heading', { name: 'Profiltext' })).toBeInViewport({
      ratio: 1,
    })
    await detailForm.locator('.form-section > summary').filter({ hasText: 'Steckbrief' }).click()
    await mobile.locator('#assistant [name=name]').fill('Testprofil')
    const card = mobile.locator('#assistant')
    await card.getByText('KI-Hilfe für Titel und Text', { exact: false }).click()
    await card.getByLabel('Notizen für OpenAI').fill('Tierschutz')
    await card.getByText('Notizen an OpenAI senden').click()
    await expect(card.locator('blockquote')).toContainText('Testvorschlag')
    await expect(card.locator('[name=headline]')).toHaveValue('')
    await card.getByText('Titel und Text durch Vorschlag ersetzen').click()
    await expect(card.locator('[name=headline]')).toHaveValue('Testvorschlag')
    await expect(card.locator('[name=story]')).toHaveValue('Ein sicherer Platz für Katzen.')
    await expect(card.locator('form[action="?/publish"]')).toHaveCount(0)
    await mobile.setViewportSize({ width: 844, height: 390 })
    await expect(card).toBeVisible()
    await expect
      .poll(() => card.evaluate((node) => node.getBoundingClientRect().height))
      .toBeLessThanOrEqual(390)
    for (const width of [320, 390, 768, 1024, 1440]) {
      await mobile.setViewportSize({ width, height: 844 })
      expect(await mobile.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    }
    await mobile.keyboard.press('Escape')
    await expect(mobile.locator('#assistant')).toBeHidden()
    await mobile.locator('.launcher').click()
    await expect(mobile.locator('#assistant [name=name]')).toHaveValue('Testprofil')
    await card.locator('[name=name]').fill('Luna')
    await card.locator('[name=story]').fill('Luna spielt.')
    await card.getByRole('button', { name: 'Entwurf speichern und prüfen', exact: true }).click()
    const previewLink = card.getByRole('link', { name: /Vorschau der Seite öffnen/ })
    await expect(previewLink).toBeVisible()
    const [catPreview] = await Promise.all([mobile.waitForEvent('popup'), previewLink.click()])
    await expect(catPreview.locator('main')).toContainText('Luna spielt.')
    await expect(catPreview.locator('main h1 em')).toHaveText('Luna')
    await expect(catPreview.locator('main .picture img')).toHaveAttribute(
      'src',
      '/icons/app-512.png',
    )
    await expect(catPreview.locator('form[action="?/publish"]')).toHaveCount(0)
    await catPreview.close()
    await expect(card.locator('form[action="?/publish"]')).toHaveCount(0)
    await mobilePanel.getByRole('button', { name: 'Start', exact: true }).click()
    await request.fill('ich möchte die katze nino updaten')
    await request.press('Enter')
    await mobilePanel.getByRole('button', { name: /Nino · Patras/ }).tap()
    await reply.fill('füge hinzu, dass nino es liebt fisch zu essen')
    await mobilePanel.getByLabel('Antwort übernehmen').tap()
    await expect(mobilePanel.getByText('Bisherige Geschichte anzeigen')).toBeVisible()
    await expect(mobilePanel.locator('.bubble ins')).toContainText(
      'Nino isst besonders gerne Fisch.',
    )
    if (process.env.KH_BUBBLE_CAPTURE)
      await mobilePanel.locator('.comparison').screenshot({ path: '.local/changes390.png' })
    await mobilePanel.getByText('Vorschlag übernehmen').tap()
    await expect(mobilePanel.locator('.summary')).toContainText('Nino isst besonders gerne Fisch.')
    await expect(mobilePanel.locator('.summary')).toContainText('Synthetisches Testprofil')
    await expect(saved).toHaveText('Chat gespeichert')
    const stopTask = mobilePanel.getByRole('button', { name: 'Aufgabe abbrechen' })
    await stopTask.tap()
    await decision.getByText('Weiterarbeiten').tap()
    await expect(mobilePanel.locator('.summary')).toContainText('Nino')
    await stopTask.tap()
    await decision.getByText('Aufgabe abbrechen', { exact: true }).tap()
    await expect(request).toHaveValue('')
    await expect(mobilePanel.locator('.work')).toHaveCount(0)
    await request.fill('ich möchte die katze nino updaten')
    await request.press('Enter')
    await expect(mobilePanel.getByRole('button', { name: /Nino · Patras/ })).toBeVisible()
    await stopTask.tap()
    await decision.getByText('Aufgabe abbrechen', { exact: true }).tap()
    await expect(request).toHaveValue('')
    await mobilePanel.getByRole('button', { name: 'Katze anlegen', exact: true }).tap()
    await reply.fill('Abbruchtest')
    await reply.press('Enter')
    await expect(saved).toHaveText('Chat gespeichert')
    await reply.fill('Chania')
    await stopTask.tap()
    await decision.getByText('Aufgabe abbrechen', { exact: true }).tap()
    await expect(stopTask).toHaveCount(0)
    await mobilePanel.getByRole('button', { name: 'Chats', exact: true }).tap()
    await expect(mobile.locator('.journal')).toContainText('Luna')
    await expect(mobile.locator('.journal')).not.toContainText('Abbruchtest')
  } finally {
    await safari.close()
  }
  page.setDefaultTimeout(7500)
  expect((await reader.request.get('/api/admin/chats')).status()).toBe(403)
  expect((await page.request.get('/api/admin/chats')).status()).toBe(403)
  const panel = page.locator('#assistant')
  await page.locator('.launcher').click()
  await expect(panel).toHaveAccessibleName('Kai (介)')
  if (process.env.KH_KAI_CAPTURE)
    await panel
      .locator('.cap')
      .screenshot({ path: '.local/kai-desktop.png', animations: 'disabled' })
  await capture('assistant')
  const helpButton = panel.getByRole('button', { name: 'Hinweise zu OpenAI' })
  const tooltip = panel.getByRole('tooltip')
  await page.setViewportSize({ width: 1440, height: 960 })
  const nameButton = panel.getByRole('button', { name: 'Kai (介)', exact: true })
  await nameButton.hover()
  await expect(tooltip).toContainText('KatzenHerz und AI')
  await page.mouse.move(0, 0)
  await expect(tooltip).toBeHidden()
  await helpButton.focus()
  await helpButton.press('Shift+Tab')
  await expect(nameButton).toBeFocused()
  await expect(tooltip).toContainText('KatzenHerz und AI')
  await nameButton.press('Escape')
  await expect(tooltip).toBeHidden()
  await helpButton.hover()
  await expect(tooltip).toBeVisible()
  await page.mouse.move(0, 0)
  await expect(tooltip).toBeHidden()
  await helpButton.press('Enter')
  await expect(tooltip).toBeVisible()
  if (process.env.KH_BUBBLE_CAPTURE) await panel.screenshot({ path: '.local/help1440.png' })
  await helpButton.press('Escape')
  await expect(tooltip).toBeHidden()
  await expect(helpButton).toBeFocused()
  await page.setViewportSize({ width: 390, height: 844 })
  await watchTabs(page)
  const tabs = panel.locator('.tabs button')
  await tabs.nth(1).press('Enter')
  const count = Number((await tabs.nth(1).innerText()).match(/\d+/)?.[0])
  expect(count).toBeGreaterThan(1)
  await expect(panel.locator('.body .task')).toHaveCount(count)
  await expect(tabs.nth(1)).toBeFocused()
  await expectMotion(page)
  await tabs.first().click()
  await tabs.last().click()
  await tabs.first().click()
  await expectMotion(page)
  await expect(tabs.first()).toHaveAttribute('aria-pressed', 'true')
  const ask = panel.getByLabel('Aufgabe', { exact: true })
  const chat = panel.getByLabel('Deine Antwort im Chat')
  const send = panel.getByLabel('Antwort übernehmen')
  await expect(panel.getByRole('button', { name: 'Mit OpenAI' })).toHaveCount(0)
  await ask.fill('Testgeschichte über Luna')
  await ask.press('Enter')
  await expect(panel.getByText('Luna spielt in der Morgensonne.')).toBeVisible()
  await chat.fill('Bitte kürzer schreiben')
  await send.click()
  await expect(panel.locator('.bubble').filter({ hasText: 'Luna spielt.' })).toBeVisible()
  await expect(helpButton).toBeVisible()
  await capture('proposal')
  await panel.getByText('Vorschlag übernehmen').click()
  for (const answer of ['Testredaktion', 'Testquelle']) {
    await chat.fill(answer)
    await send.click()
  }
  await panel.getByRole('button', { name: 'Überspringen' }).click()
  await expect(panel.getByText('Sind die Nutzungsrechte geklärt?')).toHaveCount(0)
  await expect(panel.locator('.summary')).toContainText('Luna spielt.')
  await capture('summary')
  await panel.locator('.summary button').filter({ hasText: 'Testquelle' }).click()
  const inline = panel.locator('.inlineEditor')
  const section = (name: string) =>
    inline.locator('summary').filter({ hasText: new RegExp('^' + name + '$') })
  await expect(inline.getByLabel('Öffentliche Quelle')).toBeFocused()
  await inline.getByRole('button', { name: 'Fotogalerie bearbeiten' }).click()
  await expect(inline.getByRole('checkbox')).toHaveCount(0)
  const attachment = inline.locator('input[type=file]')
  await attachment.setInputFiles('static/photos/cali.webp')
  await inline.getByRole('checkbox').check()
  await attachment.setInputFiles('static/photos/amber.webp')
  await expect(inline.getByRole('checkbox')).not.toBeChecked()
  await attachment.setInputFiles([])
  await expect(inline.getByRole('checkbox')).toHaveCount(0)
  await inline.getByText('Zurück zur Geschichte').click()
  await section('Angaben zum Beitrag').click()
  await inline.getByLabel('Öffentliche Quelle').fill('Testquelle korrigiert')
  await inline.getByLabel('Öffentlicher Autorenname').fill('Testredaktion zwei')
  await expect(inline.getByLabel('Öffentliche Quelle')).toHaveValue('Testquelle korrigiert')
  await panel.getByRole('button', { name: 'Entwurf speichern und prüfen' }).click()
  const draftLink = panel.getByRole('link', { name: /Vorschau der Seite öffnen/ })
  await expect(draftLink).toBeVisible()
  await expect(panel.locator('.receipt .note').last()).toContainText('Öffentliche Quelle')
  const review = panel.locator('form[action="?/review"]')
  await expect(review).not.toContainText('Rechte')
  const language = review.getByLabel('Sprache der Fassung')
  await language.selectOption('en')
  await expect(review.locator('ins').filter({ hasText: 'Luna is playing.' })).toBeVisible()
  await language.selectOption('el')
  await expect(review).toContainText('Η Λούνα παίζει.')
  await expect(review).not.toContainText('Luna is playing.')
  await expect(review.getByRole('checkbox')).toHaveCount(1)
  await expect(review.getByRole('checkbox')).not.toBeChecked()
  expect((await review.getByRole('checkbox').boundingBox())?.width).toBeGreaterThanOrEqual(24)
  if (process.env.KH_BUBBLE_CAPTURE) {
    await review.getByRole('checkbox').scrollIntoViewIfNeeded()
    await panel.screenshot({ path: '.local/reviewWidget.png', animations: 'disabled' })
  }
  await expect(panel.locator('[name="de-CH"]')).toHaveValue('approved')
  expect((await reader.request.post('/api/admin/translations')).status()).toBe(403)
  await capture('draft')
  const draftUrl = await draftLink.getAttribute('href')
  expect((await reader.request.get(draftUrl!)).status()).toBe(403)
  const preview = await page.context().newPage()
  await preview.goto(draftUrl!)
  await expect(preview.locator('main')).toContainText('Luna spielt.')
  await expect(preview.locator('form[action="?/publish"]')).toHaveCount(0)
  await preview.close()
  await expect(panel.locator('form[action="?/publish"]')).toHaveCount(0)
  await panel.getByRole('button', { name: 'Start', exact: true }).click()
  await panel.getByLabel('Aufgabe', { exact: true }).fill('Update für Luna')
  await panel.getByLabel('Senden').click()
  await expect(panel.getByRole('button', { name: /Luna · Athen/ })).toContainText(
    'Nur in der privaten Timeline',
  )
  await panel.getByRole('button', { name: /Luna · Patras/ }).click()
  const story = 'Luna geniesst heute die Sonne auf der Terrasse.'
  await section('Inhalt').click()
  await expect(inline.getByLabel('Empfänger')).toHaveValue('shared')
  await expect(inline.getByText('Alternativtext', { exact: true })).toHaveCount(0)
  await inline.getByLabel('Deutscher Text').fill(story)
  await panel.getByText('Felder im Detail').click()
  await panel.getByRole('button', { name: 'Start', exact: true }).click()
  await panel.locator('.chip').filter({ hasText: 'Instagram prüfen' }).click()
  await panel.getByText('Bei dieser Aufgabe bleiben').click()
  await expect(panel.locator('[name=story]')).toHaveValue(story)
  await expandSections(page)
  await panel.locator('[name=photo]').setInputFiles('static/photos/cali.webp')
  await panel.locator('[name=alt]').fill('Testbild einer Katze im Garten')
  await panel.locator('[name=rights]').check()
  await expect(panel.locator('.sync')).toHaveText('Chat gespeichert')
  await page.reload()
  await expect(panel.locator('[name=story]')).toHaveValue(story)
  await expect(panel.locator('[name=alt]')).toHaveValue('Testbild einer Katze im Garten')
  await expect
    .poll(() =>
      panel.locator('[name=photo]').evaluate((node) => (node as HTMLInputElement).files?.[0]?.name),
    )
    .toBe('cali.webp')
  await panel.getByLabel('Minimieren').click()
  await expect(panel).toBeHidden()
  await page.setViewportSize({ width: 1440, height: 960 })
  await page.locator('main nav a').nth(1).click()
  await page.locator('.launcher').click()
  await expect(panel.locator('[name=story]')).toHaveValue(story)
  await expect(panel.locator('.cap')).toContainText('Luna · Patras')
  await panel.getByRole('button', { name: 'Start', exact: true }).click()
  await panel.locator('.chip').filter({ hasText: 'Instagram prüfen' }).click()
  await panel.getByText('Entwurf speichern und wechseln').click()
  await expect(panel.locator('.taskcard')).toHaveAttribute('data-path', '/de/admin/instagram')
  await panel.getByRole('button', { name: /Aufgaben \(/ }).click()
  await panel.getByText('Privates Update · Luna · Patras', { exact: false }).first().click()
  await expect(panel.getByText(story)).toBeVisible()
  await panel.getByText('Prüfen', { exact: true }).click()
  const checks = panel.locator('form[action="?/review"] [type=checkbox]')
  await expect(checks).toHaveCount(1)
  for (const box of await checks.all()) await box.check()
  await panel.getByText('Zur Vorschau').click()
  await expect(panel.getByText('Empfänger prüfen')).toBeVisible()
  await inspectLayout(page, 'admin-update')
  await capture('preview')
  await panel.getByText('Empfänger prüfen').click()
  await expect(panel.locator('.receipt').last()).toContainText('Vorschau angesehen')
  await capture('confirm')
  await panel.getByText('Update für Paten freigeben').press('Enter')
  await reader.goto('/de/mein-bereich')
  await expect(reader.getByText(story)).toHaveCount(0)
  await panel.getByText('Update für Paten freigeben').click()
  await expect(panel.getByText('Veröffentlicht', { exact: true })).toBeVisible()
  await reader.reload()
  await expect(reader.getByText(story)).toHaveCount(0)
  await reader.goto('/de/mein-bereich/patenschaften')
  await expect(reader.getByText(story)).toBeVisible()
  await reader.goto('/de/mein-bereich')
  await panel.getByRole('button', { name: 'Chats', exact: true }).click()
  await panel.getByRole('button', { name: /^Abgeschlossen/ }).click()
  const finishedRows = panel.getByRole('list', { name: 'Abgeschlossene Chats' }).locator('.line')
  await expect(finishedRows.first()).toContainText('Update · Luna · Patras')
  if (process.env.KH_DETAIL_CAPTURE)
    await page.screenshot({ path: '.local/completed.png', animations: 'disabled' })
  await finishedRows.first().click()
  await expect(panel.locator('.receipt').last()).toContainText('Update freigegeben')
  await expect(panel.locator('.journal form')).toHaveCount(0)
  await panel.getByText('Alle Chats', { exact: true }).click()
  await expect(finishedRows.first()).toBeVisible()
  await expect(reader).toHaveTitle('Übersicht · KatzenHerz')
  await reader.locator('.member nav a[href$="/konto"]').click()
  await expect(reader).toHaveTitle('Account · KatzenHerz')
  await reader.goBack()
  await expect(reader).toHaveTitle('Übersicht · KatzenHerz')
  await inspectRoutes(reader, {
    member: '/de/mein-bereich',
    favorites: '/de/mein-bereich/favoriten',
    plans: '/de/mein-bereich/patenschaften',
    notifications: '/de/mein-bereich/konto?notifications=1',
    account: '/de/mein-bereich/konto',
    certificates: '/de/mein-bereich/bescheinigungen',
    billing: '/de/mein-bereich/zahlungen',
    impact: '/de/mein-bereich/zahlungen#verlauf',
    inbox: '/de/mein-bereich/fragen',
    timeline: '/de/mein-bereich/katzen/' + animal,
    ask: '/de/mein-bereich/katzen/' + animal + '?compose=1#updates',
    greekAccount: '/el/mein-bereich/konto',
    greekPlans: '/el/mein-bereich/patenschaften',
  })
  await reader.goto('/de/mein-bereich/patenschaften')
  await capture('returning', reader)
  await reader.locator('a[href="/de/mein-bereich/katzen/' + animal + '"]').click()
  await reader.waitForURL('**/mein-bereich/katzen/*')
  await expect(reader).toHaveTitle(/Neuigkeiten · Luna · Patras/)
  await capture('timeline', reader)
  await reader.getByText('Neue Nachricht senden', { exact: true }).click()
  await reader.locator('textarea').fill('Wie geht es Luna heute?')
  await reader.getByText('Privat senden →').click()
  await expect(reader.getByText('Wie geht es Luna heute?')).toBeVisible()
  await page.goto('/launch')
  let calls = 0
  page.on('request', (req) => {
    if (/\/api\/admin\/(suggestions|dialog)/.test(req.url())) calls++
  })
  await panel.getByLabel('Aufgabe', { exact: true }).fill('Beantworte die nächste Frage')
  await panel.getByLabel('Senden').click()
  await panel.locator('.thread .bubbles').waitFor()
  const thread =
    '/de/admin/posteingang/' +
    (await reader.locator('.follow').first().getAttribute('href'))!.split('/').pop()
  if ((await panel.locator('.taskcard').getAttribute('data-path')) !== thread)
    await page.goto(thread + '?assistant=1')
  await expect(panel.locator('.thread .bubbles .speech')).toContainText('Wie geht es Luna heute?')
  await inspectRoutes(page, { adminThread: thread })
  await panel.getByLabel('Deine Antwort im Chat').fill('Luna ist heute sehr verspielt.')
  await panel.getByLabel('Antwort übernehmen').click()
  await panel.getByRole('button', { name: 'Antwort prüfen' }).click()
  await panel.locator('form[action="?/send"] [name=confirm]').check()
  await panel.getByText('Antwort privat senden').click()
  await expect(panel.locator('form[action="?/send"]')).toHaveCount(0)
  await expect(panel.locator('.receipt')).toContainText(['Antwort entworfen', 'Antwort gesendet'])
  await reader.reload()
  await expect(reader.getByText('Luna ist heute sehr verspielt.')).toBeVisible()
  expect(calls).toBe(0)
  await page.goto('/de/admin')
  const recent = page.locator('a.recent')
  const events = await recent.evaluateAll((nodes) =>
    nodes.map((a) => [
      a.getAttribute('href')!,
      a.querySelector('span')!.firstChild!.textContent!.trim(),
    ]),
  )
  expect(events.length).toBeGreaterThanOrEqual(2)
  expect(events.length).toBeLessThanOrEqual(5)
  expect(events.map(([, label]) => label)).toContain('Private Frage beantwortet')
  expect(events.map(([, label]) => label)).toContain('Update veröffentlicht')
  await expect(
    recent.filter({
      hasText: /Entwurf gespeichert|Anmeldung bestätigt|Redaktionelle Aktivität|abgerufen|Vorschau/,
    }),
  ).toHaveCount(0)
  await capture('recent')
  await watchTabs(page)
  for (const [path, label] of events) {
    const eventId = new URL(path, page.url()).searchParams.get('event')
    expect(eventId).toBeTruthy()
    await page.locator('a.recent[href="' + path + '"]').click()
    await expect(page.locator('.highlight')).toHaveAttribute('data-event', eventId!)
    if (path === events[0][0]) await expectEntry(page, 'panel')
    await expect(page.locator('.highlight h2')).toHaveText(label)
    await expect(page.locator('[data-tab-content] a[href="/de/admin"]')).toHaveCount(0)
    if (label === 'Update veröffentlicht') {
      await expect(page.locator('.detail')).toContainText(story)
      await capture('event')
    }
    await page.goBack()
    await expect(recent.first()).toBeVisible()
  }
  expect((await reader.request.get(events[0][0])).status()).toBe(403)
  expect((await page.request.get('/de/admin/verlauf?event=' + crypto.randomUUID())).status()).toBe(
    404,
  )
  expect((await page.request.get('/de/admin/verlauf?event=invalid')).status()).toBe(400)
  await page.goto('/de/admin/verlauf?view=activity')
  await capture('activity')
  await watchTabs(page)
  await expect(
    page.locator('.activity').filter({ hasText: 'Redaktionelle Aktivität' }),
  ).toHaveCount(0)
  await expect(page.locator('.activity[href="' + events[0][0] + '"]')).toBeVisible()
  await page.locator('.views').getByText('Freigaben', { exact: true }).click()
  await expectMotion(page)
  await capture('releases')
  await page.locator('.filters').getByText('Private Beiträge').click()
  await page.waitForURL(/kind=private/)
  await expect(page.locator('.ledger .record').nth(1)).toBeVisible()
  await expect(
    page.locator('.ledger .record').filter({ hasNotText: /Private Antwort|Privates Update/ }),
  ).toHaveCount(0)
  await expect(page.locator('.ledger .record').first()).toContainText('Private Antwort')
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  }
  expect((await reader.request.post('/api/admin/profile-options')).status()).toBe(403)
  for (const path of [
    'katzen',
    'katzen/' + animal,
    'inhalte',
    'entwuerfe',
    'aktionen',
    'instagram',
    'seiten/verein',
    'offline',
    'posteingang',
    'beitraege',
    'verlauf',
    'gedenken/' + animal,
  ]) {
    const res = await page.goto('/de/admin/' + path)
    expect(res?.status(), path).toBe(200)
    await expect(page.locator('[data-tab-content] a[href="/de/admin"]')).toHaveCount(0)
    await expect(page.locator('nav[aria-label="Redaktion"] a[href="/de/admin"]')).toHaveCount(1)
    await inspectLayout(
      page,
      'admin-' + path.split('/')[0] + (path.startsWith('katzen/') ? '-detail' : ''),
    )
    const surface = page.locator('[data-tab-content]')
    await expect
      .poll(
        () =>
          surface.evaluate((node) => {
            const first = node.firstElementChild
            return first
              ? Math.abs(first.getBoundingClientRect().left - node.getBoundingClientRect().left)
              : -1
          }),
        { message: path },
      )
      .toBe(0)
    if (path === 'beitraege') {
      const chart = page.locator('.trend')
      await expect(chart.getByRole('heading', { name: 'Tagesabgleich' })).toHaveCount(1)
      const day = chart.getByLabel('Tag auswählen')
      for (const size of [90, 7, 30]) {
        await chart.getByText(size + ' Tage', { exact: true }).click()
        await expect(day.locator('option')).toHaveCount(size)
        await expect(chart.locator('.plot svg')).toBeVisible()
        const last = await day.inputValue()
        await chart.locator('.plot svg').click()
        await expect(day).not.toHaveValue(last)
        await expect(chart.locator('.metrics')).toContainText('Erstattungen')
        await chart.getByLabel('Vorheriger Tag').click()
      }
      await expect(chart.locator('.plot svg')).not.toContainText('1500')
      await expect
        .poll(() =>
          chart.locator('.plot svg text').evaluateAll((nodes) => {
            const labels = nodes
              .filter((n) => n.textContent?.endsWith('.'))
              .map((n) => n.getBoundingClientRect())
              .sort((a, b) => a.left - b.left)
            return labels.every((r, i) => !i || r.left >= labels[i - 1].right)
          }),
        )
        .toBe(true)
      await chart.screenshot({ path: '.local/merged-trend.png', animations: 'disabled' })
      await capture('trend')
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
    }
    await expect(page.locator('.launcher')).toHaveCount(1)
    await expect(page.locator('main .surface form[method=post]')).toHaveCount(0)
  }
  await page.goto('/de/admin/katzen/' + animal)
  await page.locator('html[data-hydrated=true]').waitFor()
  await page.locator('.launcher').click()
  await panel.getByRole('button', { name: 'Start', exact: true }).click()
  await expect(page).toHaveTitle(/Luna · Patras/)
  await panel.getByLabel('Minimieren').click()
  const adminNav = page.getByRole('navigation', { name: 'Redaktion' })
  await adminNav.getByText('Katzen', { exact: true }).click()
  await expect(page).toHaveTitle('Katzen · KatzenHerz Redaktion')
  await adminNav.getByText('Posteingang').click()
  await expect(page).toHaveTitle('Posteingang · KatzenHerz Redaktion')
  await adminNav.getByText('Inhalte', { exact: true }).click()
  await expect(page).toHaveTitle('Geschichten · KatzenHerz Redaktion')
  const shell = await page.evaluate(() => performance.timeOrigin)
  const backToAdmin = async () => {
    await page.goBack()
    expect(await page.evaluate(() => performance.timeOrigin)).toBe(shell)
  }
  await backToAdmin()
  await expect(page).toHaveTitle('Posteingang · KatzenHerz Redaktion')
  await backToAdmin()
  await expect(page).toHaveTitle('Katzen · KatzenHerz Redaktion')
  await backToAdmin()
  await expect(page).toHaveTitle(/Luna · Patras/)
  await page.locator('.launcher').click()
  const resume = panel.getByRole('button', { name: /Hier weiterarbeiten/ })
  await expect(resume).toBeInViewport()
  await expect(resume).toContainText('Katzen → Luna · Patras')
  await capture('context')
  await resume.click()
  await expect(panel.locator('.taskcard')).toHaveAttribute(
    'data-path',
    new RegExp('/katzen/' + animal),
  )
  await page.goto('/launch')
  await expect(panel).toBeVisible()
  await page.setViewportSize({ width: 1440, height: 960 })
  await panel.getByRole('button', { name: 'Start', exact: true }).click()
  await ask.fill('Update für Luna')
  await ask.press('Enter')
  await panel.getByRole('button', { name: /Luna · Athen.*Keine aktiven Paten/ }).click()
  await section('Inhalt').click()
  await expect(inline.getByLabel('Empfänger')).toHaveValue('shared')
  await expect(inline.getByLabel('Empfänger').locator('option')).toHaveCount(1)
  await expect(panel.locator('.intro').first()).toContainText('keine E-Mail')
  const news = 'Luna spielt im Garten. Test ohne aktive Paten.'
  const athensCat = await panel.locator('[name=animal]').inputValue()
  await inline.getByLabel('Deutscher Text').fill(news)
  await inline.getByText('Entwurf speichern und prüfen').click()
  const timelineReview = panel.locator('form[action="?/review"]')
  await timelineReview.getByRole('checkbox').check()
  await timelineReview.getByText('Zur Vorschau').click()
  await expect(panel.getByText('0 aktive Empfänger · 0 E-Mails')).toBeVisible()
  await panel.getByText('Timeline prüfen').click()
  await panel.getByText('In privater Timeline veröffentlichen').click()
  await expect(panel.getByText('Veröffentlicht', { exact: true })).toBeVisible()
  await reader.goto('/de/mein-bereich')
  await expect(reader.getByText(news)).toHaveCount(0)
  await reader.goto('/de/patenschaft/' + athensCat)
  await reader.getByLabel('PayPal').check()
  await reader.locator('[name=consent]').check()
  await reader.getByText('Weiter →').click()
  execFileSync('pnpm', ['provider', await reader.locator('code').innerText(), 'paid'], {
    stdio: 'pipe',
  })
  await reader.goto('/de/mein-bereich/katzen/' + athensCat)
  await expect(reader.getByText(news)).toBeVisible()
  await panel.getByRole('button', { name: 'Start', exact: true }).click()
  await ask.fill('Update von Luna aus der Timeline löschen')
  await ask.press('Enter')
  await panel.getByRole('button', { name: /Luna · Athen/ }).click()
  await panel
    .getByRole('link', { name: /Entfernung prüfen/ })
    .filter({ hasText: news })
    .click()
  await expect(panel.getByText('Zurück zur privaten Timeline')).toBeVisible()
  await panel.getByLabel('Interner Grund').fill('Test abgeschlossen')
  await panel.getByLabel('Nächster Schritt').selectOption('hide')
  await panel.getByRole('button', { name: 'Zurückziehen', exact: true }).click()
  await page.locator('dialog.decision button').last().click()
  await expect(panel.getByText('✓ Zurückgezogen')).toBeVisible()
  await expect(panel.getByText(/Du hast für diese Katze noch keine/)).toBeVisible()
  await reader.reload()
  await expect(reader.getByText(news)).toHaveCount(0)
  await panel.getByRole('button', { name: 'Start', exact: true }).click()
  await reader.close()
  await ask.fill('Profil von Nino')
  await ask.press('Enter')
  await panel.getByRole('button', { name: /Nino · Patras/ }).click()
  await expect(panel.locator('[name=name]')).toHaveValue('Nino')
  await expect(panel.getByText('Was möchtest du ändern?')).toBeVisible()
  await expect(panel.locator('[name=recipient]')).toHaveCount(0)
  await expect(panel.locator('.note').last()).toContainText('Du hast Nino')
  if (process.env.KH_BUBBLE_CAPTURE)
    await panel.screenshot({ path: '.local/profileWidget.png', animations: 'disabled' })
  await expect(inline.locator('.form-section[open]')).toHaveCount(0)
  await section('Inhalt').click()
  await inline
    .getByLabel('Geschichte auf Deutsch')
    .fill('Synthetisches Testprofil 4. Am Abend schläft Nino im Hof.')
  await section('Inhalt').click()
  await expect(inline.getByLabel('Geschichte auf Deutsch')).toBeHidden()
  await section('Inhalt').click()
  await expect(inline.getByLabel('Geschichte auf Deutsch')).toHaveValue(/Am Abend schläft Nino/)
  await section('Profil').click()
  const choose = (label: string) => inline.getByRole('button', { name: label, exact: true })
  for (const [label, value] of [
    ['Persönlichkeit', 'Testneugierig'],
    ['Standort', 'Testinsel'],
  ]) {
    await choose(label).click()
    if (process.env.KH_BUBBLE_CAPTURE)
      await inline
        .locator('.picker')
        .filter({ hasText: label })
        .screenshot({ path: '.local/choices-' + label + '.png', animations: 'disabled' })
    await choose('+ ' + label + ' hinzufügen').click()
    await inline.getByLabel(label + ' suchen oder hinzufügen').fill(value)
    await choose('Dauerhaft speichern').click()
    await expect(choose(label)).toHaveText(new RegExp(value))
    await choose(label).click()
    await inline.getByLabel(label + ' suchen oder hinzufügen').fill(' ' + value.toLowerCase() + ' ')
    await choose('+ ' + label + ' hinzufügen').click()
    await choose('Vorhandene Option wählen').click()
  }
  await choose('Standort').click()
  await choose('Patras').click()
  await expect(panel.locator('.sync')).toHaveText('Chat gespeichert')
  await page.reload()
  await section('Inhalt').click()
  await section('Profil').click()
  for (const [label, value] of [
    ['Persönlichkeit', 'Testneugierig'],
    ['Standort', 'Testinsel'],
  ]) {
    await choose(label).click()
    await expect(choose(value)).toHaveCount(1)
    await page.keyboard.press('Escape')
    await expect(choose(label)).toHaveAttribute('aria-expanded', 'false')
  }
  await choose('Persönlichkeit').click()
  await choose('Neugierig').click()
  await inline.getByLabel('Sprache der Fassung').selectOption('en')
  await expect(section('Inhalt')).toHaveCount(0)
  await inline.getByLabel('Geschichte').fill('Nino sleeps in the courtyard.')
  await inline.getByLabel('Sprache der Fassung').selectOption('de')
  await section('Inhalt').click()
  await expect(choose('Persönlichkeit')).toContainText('Neugierig')
  await expect(panel.locator('.inlineEditor').getByLabel('Geschichte auf Deutsch')).toBeVisible()
  await expect(panel.getByText('Aktuellen Wortlaut an OpenAI mitsenden')).toHaveCount(0)
  const original = await panel.locator('[name=story]').inputValue()
  expect(original).toContain('Synthetisches Testprofil')
  await expect(panel.locator('.sync')).toHaveText('Chat gespeichert')
  // Reopen a conversation from before additions were supported.
  await page.route(
    '**/api/admin/chats?id=*',
    async (route) => {
      const response = await route.fetch()
      const saved = await response.json()
      const request = 'füge hinzu: sie liebt es, fisch zu essen'
      delete saved.state.guide.appendStory
      saved.state.guide.followup = request
      saved.state.lines.push({ role: 'user', text: request }, { role: 'assistant', text: request })
      await route.fulfill({ response, json: saved })
    },
    { times: 1 },
  )
  await page.reload()
  await panel.getByRole('button', { name: 'Ergänzung vorschlagen' }).click()
  await expect(panel.getByText('Bisherige Geschichte anzeigen')).toBeVisible()
  await expect(panel.locator('[name=story]')).toHaveValue(original)
  await expect(panel.locator('.sync')).toHaveText('Chat gespeichert')
  await page.reload()
  await expect(panel.getByText('Bisherige Geschichte anzeigen')).toBeVisible()
  await chat.fill('Kürzer bitte')
  await send.click()
  await expect(panel.locator('.bubble ins').first()).toContainText('Nino liebt Fisch.')
  await expect(panel.locator('.bubble del')).toHaveText('schläft')
  await expect(panel.locator('.bubble ins').last()).toHaveText('ruht')
  if (process.env.KH_BUBBLE_CAPTURE)
    await panel.locator('.bubble .comparison').screenshot({ path: '.local/changes1440.png' })
  await panel.getByText('Neue Fassung lesen').click()
  await expect(panel.locator('.bubble details[open]')).not.toContainText('schläft')
  await expect(panel.locator('[name=story]')).toHaveValue(original)
  await panel.getByText('Vorschlag übernehmen').click()
  const combined = original.replace('Am Abend schläft', 'Nino liebt Fisch. Am Abend ruht')
  await expect(panel.locator('[name=story]')).toHaveValue(combined)
  await expect(panel.locator('.summary')).toContainText('Nino liebt Fisch.')
  await panel.locator('.summary button').filter({ hasText: 'Nino liebt Fisch.' }).click()
  const galleryErrors: Error[] = []
  const captureGalleryError = (error: Error) => galleryErrors.push(error)
  page.on('pageerror', captureGalleryError)
  await inline.getByRole('button', { name: 'Fotogalerie bearbeiten' }).click()
  await expect(panel.getByRole('region', { name: 'Fotogalerie' })).toBeVisible()
  await inline.locator('input[type=file]').first().setInputFiles('static/photos/cali.webp')
  await inline.getByLabel('Alternativtext', { exact: true }).fill('Testbild einer Katze')
  page.off('pageerror', captureGalleryError)
  expect(galleryErrors).toEqual([])
  await inline.getByRole('checkbox').check()
  await inline.getByRole('button', { name: 'Entwurf speichern und prüfen' }).click()
  await expect(draftLink).toBeVisible()
  await expect(review.locator('ins').filter({ hasText: 'Nino liebt Fisch.' })).toBeVisible()
  await language.selectOption('en')
  await expect(review).toContainText('Nino sleeps in the courtyard.')
  await expect(panel.locator('.note').last()).toContainText('Persönlichkeit')
  await review.getByRole('checkbox').check()
  const profileLink = (await draftLink.getAttribute('href'))!
  await review.getByText('Zur Freigabe').click()
  await expect(panel.getByText('✓ Prüfung abgeschlossen')).toBeVisible()
  const previous = panel.locator('.earlier')
  await expect(previous.getByText('✓ Entwurf gespeichert')).toBeHidden()
  await previous.locator(':scope > summary').click()
  await expect(panel.getByText('✓ Entwurf gespeichert')).toBeVisible()
  await previous.locator(':scope > summary').click()
  await expect(panel.getByRole('button', { name: 'Profil freigeben' })).toBeVisible()
  const details = await page.context().newPage()
  await details.goto('/de/admin/katzen/00000000-0000-4000-8000-000000000013')
  const view = details.locator('.dossier')
  for (const width of [390, 768, 1440]) {
    await details.setViewportSize({ width, height: 900 })
    await expect(view.locator('.story').getByLabel('Sprache')).toBeVisible()
    await view
      .locator('.story .heading')
      .screenshot({ path: '.local/language' + width + '.png', animations: 'disabled' })
  }
  await expect(view).toContainText('Nino liebt Fisch.')
  await view.getByRole('button', { name: 'Aktuelles Profil' }).click()
  await expect(view).not.toContainText('Nino liebt Fisch.')
  await expect(view).toContainText('Kein Foto hinterlegt')
  await view.getByRole('button', { name: 'Mein Entwurf' }).click()
  await expect(view.locator('.record img')).toHaveAttribute('src', /preview=1/)
  await details.close()
  const catPreview = await page.context().newPage()
  await catPreview.goto(profileLink)
  await expect(catPreview.locator('main')).toContainText(combined)
  await expect(catPreview.locator('main')).toContainText('Nino liebt Fisch.')
  await expect(catPreview.locator('form[action="?/publish"]')).toHaveCount(0)
  await catPreview.close()
  operator('revoke', Buffer.from((await credential()).credentialId, 'base64').toString('base64url'))
})
