import { inspectLayout } from './journeys/responsive'
import { test, expect } from '@playwright/test'
import { locales } from '../../src/lib/i18n'
import { association } from '../../src/lib/association'
test('W1 mobile menu, desktop destinations and deep links in every locale', async ({ page }) => {
  test.setTimeout(90000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [i, lang] of locales.entries()) {
    const next = locales[(i + 1) % locales.length]
    const base = '/' + lang
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(base + '/arbeit/peristeri?ref=test#main')
    const toggle = page.locator('header button')
    await expect(toggle).toHaveAccessibleName(association[lang].menu)
    await expect(page.locator('link[rel=alternate]')).toHaveCount(4)
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
      'href',
      'http://localhost:54173' + base + '/arbeit/peristeri',
    )
    await toggle.press('Enter')
    await expect(page.locator('#menu')).toBeVisible()
    await expect(page.locator('#menu [hreflang][aria-current]')).toContainText('✓')
    await page.keyboard.press('Escape')
    await expect(page.locator('#menu')).toBeHidden()
    await toggle.click()
    for (const key of ['aktuelles', 'helfen', 'verein', 'kontakt'] as const)
      await expect(page.locator('#menu a[href="' + base + '/' + key + '"]')).toHaveText(
        association[lang].nav[key],
      )
    await page.locator('#menu [hreflang="' + next + '"]').click()
    await expect(page).toHaveURL(
      'http://localhost:54173/' + next + '/arbeit/peristeri?ref=test#main',
    )
    await expect(page.locator('html')).toHaveAttribute('lang', next)
    // The language link reloads the document. Let WebKit finish the navigation before starting another.
    await page.locator('html[data-hydrated=true]').waitFor()
    await page.waitForLoadState()
    await page.goto('/')
    await expect(page).toHaveURL('http://localhost:54173/')
    await expect(page.locator('html')).toHaveAttribute('lang', next)
    await page.goto(base)
    await expect(page.locator('footer .action')).toHaveAttribute('href', base + '/spenden')
    await page.goto(base + '/arbeit?ref=test')
    await expect(page).toHaveURL('http://localhost:54173' + base + '?ref=test#arbeit')
    await page.locator('main a[href="' + base + '/arbeit/chania"]').click()
    await expect(page.locator('h1')).toHaveText(association[lang].chania[0])
    await page.setViewportSize({ width: 1440, height: 960 })
    await expect(page.locator('header nav .home')).toHaveText(association[lang].home)
    await page.locator('header nav .home').click()
    await expect(page).toHaveURL(base)
    await expect(page.locator('header .brand')).toHaveAttribute('href', base)
    await page.locator('footer .toggle').click()
    await expect(page.locator('#languages [aria-current]')).toHaveCSS('box-shadow', 'none')
    await page.keyboard.press('Escape')
    for (const key of ['aktuelles', 'helfen', 'verein', 'kontakt'] as const) {
      await page
        .locator(
          (key === 'kontakt' ? 'footer' : 'header nav') + ' a[href="' + base + '/' + key + '"]',
        )
        .click()
      await expect(page).toHaveURL('http://localhost:54173' + base + '/' + key)
      if (key === 'aktuelles') {
        const archiveTitle =
          lang === 'en'
            ? 'Stories from the archive'
            : lang === 'el'
              ? 'Ιστορίες από το αρχείο'
              : 'Geschichten aus dem Archiv'
        await expect(page.locator('h1')).toBeVisible()
        expect([association[lang][key][0], archiveTitle]).toContain(
          await page.locator('h1').innerText(),
        )
      } else await expect(page.locator('h1')).toHaveText(association[lang][key][0])
      if (key !== 'kontakt')
        await expect(page.locator('header nav [aria-current]')).toHaveCSS('box-shadow', /inset/)
      if (key !== 'kontakt')
        await expect(page.locator('header nav [aria-current]')).toHaveText(
          association[lang].nav[key],
        )
    }
  }
  await page.goto('/el/katzen?q=Luna&location=Athen')
  await page.locator('footer button').click()
  await expect(page.locator('#menu')).toBeHidden()
  await expect(page.locator('#languages a')).toHaveCount(4)
  await page.locator('#languages [hreflang=en]').click()
  await expect(page).toHaveURL(/en\/katzen\?q=Luna&location=Athen$/)
  await expect(page.locator('main [name=q]')).toHaveValue('Luna')
})
test('W1 public screens fit the dock and help routes stay separate', async ({ page }, info) => {
  test.setTimeout(90000)
  const routes = {
    home: '',
    catalogue: '/katzen',
    profile: '/katzen/00000000-0000-4000-8000-000000000010',
    signup: '/anmelden',
    gift: '/schenken',
    campaign: '/aktionen/winter',
    install: '/installieren',
    about: '/verein',
    work: '/arbeit',
    crete: '/arbeit/chania',
    athens: '/arbeit/peristeri',
    news: '/aktuelles',
    contact: '/kontakt',
    help: '/helfen',
    donate: '/spenden',
    missing: '/unknown-design-page',
  }
  for (const lang of ['de', 'el']) {
    const titles = new Map<number, string>()
    for (const [screen, path] of Object.entries(routes)) {
      const response = await page.goto('/' + lang + path)
      expect(response?.status()).toBe(screen === 'missing' ? 404 : 200)
      if (screen === 'missing') {
        await expect(page.locator('main a[href="/' + lang + '/katzen"]')).toBeVisible()
        await expect(page.locator('main a[href="/' + lang + '/kontakt"]')).toBeVisible()
      }
      if (lang === 'de') await inspectLayout(page, screen)
      await page.evaluate(() => document.fonts.ready)
      for (const width of [320, 390, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: width === 1440 ? 960 : 844 })
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
          screen + lang + width,
        ).toBeLessThanOrEqual(width)
        // Sign-in and the gift wizard use the more compact account title.
        if (screen !== 'signup' && screen !== 'gift') {
          const title = await page
            .locator('main h1')
            .first()
            .evaluate((el) => getComputedStyle(el).fontSize)
          if (screen === 'home') titles.set(width, title)
          expect(title, screen + lang + width).toBe(titles.get(width))
        }
        if (screen === 'news' && width === 768)
          expect(
            await page
              .locator('main .grid')
              .evaluate((n) => getComputedStyle(n).gridTemplateColumns.split(' ').length),
          ).toBe(2)
        if (info.project.name === 'chromium' && lang === 'de' && [390, 1440].includes(width))
          await page.screenshot({ path: info.outputPath(screen + width + '.png') })
      }
    }
  }
  await page.goto('/el/aktionen?ref=test#archiv')
  await expect(page).toHaveURL(/helfen\?ref=test#ergebnisse$/)
  await page.goto('/el/helfen')
  await expect(page.locator('main .projects h2 a').first()).toHaveAttribute(
    'href',
    '/el/aktionen/winter',
  )
  await expect(page.locator('.tabby')).toHaveCount(0)
  await expect(page.locator('.questions summary')).toHaveCount(11)
  await expect(page.locator('#aktionen [role=progressbar]').first()).toBeVisible()
  await expect(page.locator('#ergebnisse .action')).toHaveCount(0)
  const links = page.locator('main .tiles a')
  await expect(links).toHaveCount(3)
  for (const [i, key] of ['patenschaft', 'spenden', 'schenken'].entries())
    await expect(links.nth(i)).toHaveAttribute('href', '/el/' + key)
  await page.locator('main details:not(.archive) summary').last().press('Enter')
  await expect(page.locator('main details:not(.archive)[open] a')).toHaveAttribute(
    'href',
    '/el/kontakt',
  )
  expect((await page.request.get('/el/arbeit/other')).status()).toBe(404)
})
test('W1 contact preserves input, binds confirmation and delivers once to Mailpit', async ({
  page,
}) => {
  await page.goto('/en/kontakt')
  // An SSR form can be visible while WebKit is still hydrating its controls.
  const ready = page.locator('html[data-hydrated=true]')
  await ready.waitFor()
  const text = 'Synthetic ' + crypto.randomUUID()
  const form = { name: 'Nora', email: 'nora@example.test', topic: '4', message: text }
  await expect(page.locator('form small')).toContainText('test inbox')
  await page.fill('[name=name]', form.name)
  await page.fill('[name=email]', form.email)
  await page.selectOption('[name=topic]', form.topic)
  const submit = async (step: string, status = 200) => {
    const response = page.waitForResponse(
      (r) => r.request().method() === 'POST' && new URL(r.url()).pathname === '/en/kontakt',
    )
    await page.locator('form button[value="' + step + '"]').click()
    expect((await response).status()).toBe(status)
    await page.waitForLoadState('load')
    await ready.waitFor()
  }
  await page.fill('textarea', '   ')
  await submit('preview', 400)
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page.locator('[name=email]')).toHaveValue(form.email)
  await page.fill('textarea', text)
  await submit('preview')
  await expect(page.locator('form p').last()).toHaveText(text)
  await expect(page.locator('form p').first()).toContainText('Existing sponsorship')
  await submit('edit')
  await expect(page.locator('textarea')).toHaveValue(text)
  await submit('preview')
  await expect(page.locator('form p').last()).toHaveText(text)
  const token = await page.locator('[name=token]').inputValue()
  const post = (message: string) =>
    page.request.post('/en/kontakt', {
      headers: { Origin: new URL(page.url()).origin, Accept: 'text/html' },
      form: { ...form, message, token, step: 'send' },
    })
  expect((await post('changed')).status()).toBe(409)
  await submit('send')
  await expect(page.locator('form [role=status]')).toContainText('test inbox accepted')
  expect((await post(text)).status()).toBe(409)
  await expect
    .poll(
      async () =>
        (
          await (
            await fetch(
              'http://127.0.0.1:58025/api/v1/search?query=' +
                encodeURIComponent('to:contact@example.test ' + text.split(' ')[1]),
            )
          ).json()
        ).messages.length,
    )
    .toBe(1)
})

// A new context keeps the previous viewport's Back navigation out of the sign-in redirect.
for (const [width, height] of [
  [390, 844],
  [1440, 960],
]) {
  test(
    'Public fragments clear the returning header and short pages fill the viewport at ' + width,
    async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      const settled = async () => {
        await page.waitForSelector('html[data-hydrated=true]')
        await page.evaluate(async () => {
          await document.fonts.ready
          await new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          )
        })
      }
      const checkTarget = async (id: string) => {
        await expect(page).toHaveURL(new RegExp('#' + id + '$'))
        await settled()
        await expect
          .poll(() =>
            page.evaluate((id) => {
              const h = document.querySelector('header')!
              return document.getElementById(id)!.getBoundingClientRect().top - h.offsetHeight
            }, id),
          )
          .toBeGreaterThanOrEqual(11)
      }
      await page.setViewportSize({ width, height })
      await page.goto('/de/mein-bereich/favoriten', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL('/de/anmelden?next=favoriten')
      await settled()
      const footer = page.locator('footer')
      // The full sign-in card can extend below the fold on a phone.
      await expect
        .poll(() => footer.evaluate((f) => f.getBoundingClientRect().bottom - innerHeight))
        .toBeGreaterThan(-1)
      await page.setViewportSize({ width, height: height + 320 })
      await expect
        .poll(() =>
          footer.evaluate((f) => Math.abs(f.getBoundingClientRect().bottom - innerHeight)),
        )
        .toBeLessThan(1)
      await page.setViewportSize({ width, height })
      for (const [path, id] of [
        ['/de#arbeit', 'arbeit'],
        ['/de/helfen#aktionen', 'aktionen'],
        ['/de/aktionen', 'aktionen'],
        ['/de/helfen#ergebnisse', 'ergebnisse'],
        ['/de/aktionen/winter#donation', 'donation'],
      ]) {
        await page.goto(path)
        await checkTarget(id)
      }
      await page.reload()
      await checkTarget('donation')
      await expect(page.locator('#donation [name=campaign]')).toHaveCount(1)
      if (width === 390) {
        await page.goto('/de/aktionen/winter')
        await settled()
        await page.evaluate(() => scrollTo(0, 200))
        await expect
          .poll(() => page.locator('header').evaluate((h) => h.getBoundingClientRect().bottom))
          .toBeLessThanOrEqual(1)
        await expect(page.locator('.fundraiser #donation form')).toBeVisible()
        await page.locator('.campaigns-back').click()
        await expect
          .poll(() => page.locator('#aktionen').evaluate((el) => el.getBoundingClientRect().top))
          .toBeLessThan(140)
      } else await page.goto('/de/helfen#aktionen')
      await page.locator('#aktionen a.action[href$="/winter#donation"]').click()
      await checkTarget('donation')
      await page.goBack()
      await expect(page).toHaveURL(/helfen#aktionen$/)
      await expect(page.locator('#aktionen a.action[href$="/winter#donation"]')).toBeInViewport()
    },
  )
}

test('A same-page results jump clears the header after the archive expands', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/de/helfen#aktionen')
  await page.waitForSelector('html[data-hydrated=true]')
  // Reproduce the archive's extra height without publishing historic reports.
  await page.evaluate(async () => {
    await document.fonts.ready
    const details = document.createElement('details')
    details.innerHTML = '<summary>Test</summary><div style="height:1600px"></div>'
    document.querySelector('#ergebnisse')!.append(details)
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    )
    window.addEventListener(
      'popstate',
      () => {
        details.open = true
      },
      { once: true },
    )
    location.hash = 'ergebnisse'
  })
  await expect(page.locator('#ergebnisse details[open]')).toBeVisible()
  await expect
    .poll(() =>
      page.evaluate(() =>
        Math.round(
          document.querySelector('#ergebnisse')!.getBoundingClientRect().top -
            document.querySelector('header')!.getBoundingClientRect().bottom,
        ),
      ),
    )
    .toBe(16)
})

test('Official social profiles in both footer layouts', async ({ page }, info) => {
  for (const [path, compact] of [
    ['/de', false],
    ['/en/anmelden', true],
  ] as const) {
    await page.goto(path)
    const footer = page.locator('footer.site')
    await expect(footer.locator('.social a')).toHaveCount(2)
    for (const [name, url] of [
      ['Facebook', 'https://www.facebook.com/KatzenHerz-114828713773990'],
      ['Instagram', 'https://instagram.com/katzenherz2020'],
    ]) {
      const link = footer.getByRole('link', { name, exact: true })
      await expect(link).toHaveAttribute('href', url)
      await expect(link).toHaveAttribute('rel', /noreferrer/)
    }
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 960 })
      await page.evaluate(() => document.fonts.ready)
      expect(await footer.evaluate((n) => n.scrollWidth - n.clientWidth)).toBeLessThan(2)
      await footer.screenshot({
        path: info.outputPath((compact ? 'compact' : 'social') + width + '.png'),
        animations: 'disabled',
      })
    }
  }
})

test('Helfen opens one answer at a time with pointer and keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/de/helfen#ergebnisse')
  await page.locator('html[data-hydrated=true]').waitFor()
  const answers = page.locator('.questions details')
  const summaries = answers.locator('summary')
  await expect(answers).toHaveCount(11)
  await expect(answers.nth(7)).toContainText('CHF 50')
  await expect(answers.nth(8)).toContainText('sieben Tage')
  await expect(answers.nth(8)).toContainText('14 Tage')
  await expect(answers.last()).toContainText('Dauerauftrag')
  const adoption = answers.filter({ hasText: 'Kann ich eine Katze adoptieren?' })
  await adoption.locator('summary').click()
  await expect(adoption).toContainText('Menschen in Griechenland')
  await expect(adoption.getByRole('link')).toHaveAttribute('href', '/de/kontakt')
  await summaries.first().click()
  await expect(answers.first()).toHaveAttribute('open', '')
  await summaries.nth(1).press('Enter')
  await expect(answers.nth(1)).toHaveAttribute('open', '')
  await expect(answers.first()).not.toHaveAttribute('open', '')
  await expect(answers.nth(1)).toContainText('Mitgliederbereich')
  await expect(summaries.nth(2)).toContainText('ohne Account')
  await summaries.nth(3).click()
  await expect(answers.nth(3)).toContainText(
    'allen Spenderinnen und Spendern einmal im Jahr eine Spendenbescheinigung',
  )
  await expect(answers.nth(4)).not.toContainText('Flohmarkt')
  await summaries.nth(6).click()
  await expect(page.locator('.questions details[open]')).toHaveCount(1)
  await expect(answers.nth(6)).toHaveAttribute('open', '')
  await expect(answers.nth(6)).toContainText('CHF 180')
  await summaries.nth(6).press('Space')
  await expect(page.locator('.questions details[open]')).toHaveCount(0)
})

test('Donation links navigate in place and settle at the intended help section', async ({
  page,
}) => {
  for (const width of [390, 820, 1440]) {
    await page.setViewportSize({ width, height: 840 })
    await page.goto('/de')
    await page.locator('html[data-hydrated=true]').waitFor()
    const start = await page.evaluate(() => performance.timeOrigin)
    await page.locator('header .give').click()
    await expect(page).toHaveURL(/helfen#hilfe$/)
    await expect
      .poll(() =>
        page
          .locator('#hilfe')
          .evaluate((el) =>
            Math.abs(
              el.getBoundingClientRect().top -
                parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop),
            ),
          ),
      )
      .toBeLessThan(42)
    expect(await page.evaluate(() => performance.timeOrigin)).toBe(start)
  }
})

test('Caregiver stories lead to the corresponding location filter', async ({ page }) => {
  for (const [area, city, portrait] of [
    ['chania', 'Chania', 'piroska-tabby.jpg'],
    ['peristeri', 'Peristeri', 'dora-aizac.webp'],
  ]) {
    await page.goto('/de/arbeit/' + area)
    await expect(page.locator('main figure img')).toHaveAttribute('src', '/photos/' + portrait)
    await expect(page.locator('main details,main a[href*="/aktionen/"]')).toHaveCount(0)
    await expect(page.locator('main .chapter')).toHaveCount(3)
    await expect(page.locator('.back')).toHaveAttribute('href', '/de#arbeit')
    await page.getByText('Katzen aus ' + city + ' entdecken').click()
    await expect(page).toHaveURL('/de/katzen?location=' + city)
    await expect(page.locator('main')).toContainText(city)
  }
})

test('Return to the top after one and a half viewports on short and wide screens', async ({
  page,
}) => {
  for (const width of [390, 820, 1440]) {
    await page.setViewportSize({ width, height: 640 })
    await page.goto('/de/helfen')
    await page.locator('html[data-hydrated=true]').waitFor()
    await page.evaluate(() => document.fonts.ready)
    const button = page.locator('button.to-top')
    await page.evaluate(() => window.scrollTo({ top: innerHeight * 1.5, behavior: 'instant' }))
    await expect(button).toBeHidden()
    await page.evaluate(() => window.scrollBy({ top: 100, behavior: 'instant' }))
    await expect(button).toBeEnabled()
    await expect(button).toHaveCSS('opacity', '1')
    const box = await button.boundingBox()
    expect(box!.x + box!.width / 2).toBeCloseTo(width / 2, 0)
    await button.click()
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
    await expect(button).toBeHidden()
  }
})
