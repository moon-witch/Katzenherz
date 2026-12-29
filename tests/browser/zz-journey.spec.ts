import { test, expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import postgres from 'postgres'
import { selection } from '../../src/lib/server/selection'
import { login } from './login'

test('Approved journey · source publication, stack, catalogue, login and beneficiary', async ({
  page,
}, info) => {
  test.setTimeout(80000)
  const url = process.env.DATABASE_URL!
  if (!/\/kh_test_[a-f0-9]{32}$/.test(url)) throw Error('Use pnpm e2e')
  const sql = postgres(url)
  // The two engines share one disposable server and loopback IP. Isolate this
  // extra OTP journey from the other authentication suites' ten-minute window.
  await sql`delete from throttle where key like 'ip:%'`
  const ids = selection.map((c) => c.id)
  const example = crypto.randomUUID()
  const prepare = (...args: string[]) =>
    execFileSync(process.execPath, ['--env-file-if-exists=.env', 'build/prepare.mjs', ...args], {
      encoding: 'utf8',
    })
  async function capture(name: string) {
    for (const [width, height] of [
      [1440, 960],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height })
      await page.evaluate(async () => {
        // Full-page captures include offscreen photos that WebKit defers until scroll.
        for (const image of document.images) {
          if (image.loading === 'lazy') image.loading = 'eager'
        }
        await document.fonts.ready
        await Promise.all(
          document
            .getAnimations()
            .filter((a) => a instanceof CSSTransition)
            .map((a) => a.finished.catch(() => {})),
        )
      })
      // A viewport change can replace the selected srcset candidate while decode is pending.
      // Require the final candidate to decode, including on the second viewport.
      await expect(async () => {
        await page.evaluate(async () => {
          await new Promise(requestAnimationFrame)
          await Promise.all(
            Array.from(document.images, async (image) => {
              const source = image.currentSrc
              await image.decode()
              if (!image.naturalWidth || image.currentSrc !== source)
                throw Error('Image changed during capture')
            }),
          )
        })
      }).toPass({ timeout: 5000 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      await page.screenshot({ path: info.outputPath(name + width + '.png') })
      if (name === 'journey')
        await page.screenshot({ path: info.outputPath('full' + width + '.png'), fullPage: true })
    }
  }
  try {
    prepare()
    prepare('--approved-stage-20261222')
    expect(prepare('--approved-stage-20261222').match(/skip existing/g)).toHaveLength(3)
    await sql`update animals set listed=false where id in ${sql(ids)}`
    await sql`update campaigns set open=false where slug='winter'`
    await page.goto('/de')
    await expect(page.locator('.rapid,.current,.post')).toHaveCount(0)
    await expect(page.locator('main h1')).toBeVisible()
    await page.locator('header nav .give').click()
    await expect(page).toHaveURL(/helfen#hilfe$/)
    await expect(page.locator('#hilfe h2')).toBeInViewport()
    await page.locator('.tiles a[href$="/spenden"]').click()
    await expect(page).toHaveURL(/\/de\/spenden$/)
    await expect(page.locator('#donation select,.causes .summary')).toHaveCount(0)
    await expect(page.locator('.causes .general')).toHaveAttribute('aria-pressed', 'true')
    await page.locator('#donation .without').click()
    await expect(page.locator('#donation form')).toHaveAttribute('action', '/de/spenden')
    await page.goto('/de/helfen')
    await expect(page.locator('#aktionen .projects')).toHaveCount(0)
    await expect(page.locator('main .tiles a')).toHaveCount(3)
    await capture('help-empty')
    await sql`update campaigns set open=true where slug='winter'`
    for (const [index, id] of ids.entries()) {
      await sql`update animals set listed=true where id=${id}`
      await page.goto('/de')
      await expect(page.locator('.post')).toHaveCount(index + 1)
      await expect(page.locator('.next')).toHaveCount(index ? 1 : 0)
    }
    await capture('journey')
    // Break only the aggregate read in the disposable browser database.
    await sql`alter table ledger rename to unavailable_ledger`
    try {
      await page.goto('/de')
      await expect(page.locator('.front')).toContainText('Pirate')
      await expect(page.locator('main')).toContainText('nicht geladen')
      await expect(page.locator('.rapid')).toHaveCount(0)
    } finally {
      await sql`alter table unavailable_ledger rename to ledger`
    }
    await page.goto('/de')
    for (const [width, height] of [
      [320, 740],
      [667, 375],
      [768, 1024],
      [844, 390],
      [1024, 768],
      [1150, 800],
      [1151, 800],
      [1280, 800],
      [1440, 820],
      [1440, 821],
      [1440, 960],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height })
      // Allow the mascot's ResizeObserver to update its viewport-wide clipping layer.
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      if (width >= 1151) {
        await page.evaluate(() => document.fonts.ready.then(() => true))
        const clearance = await page
          .locator('.post')
          .evaluateAll(
            (cards) =>
              Math.min(...cards.map((c) => c.getBoundingClientRect().top)) -
              document.querySelector('header')!.getBoundingClientRect().bottom,
          )
        expect(clearance).toBeGreaterThanOrEqual(16)
        await expect(page.locator('.front .action')).toBeInViewport({ ratio: 1 })
      }
      if (width === 667) {
        const image = (await page.locator('.front .printLink').boundingBox())!
        const title = (await page.locator('.front h1').boundingBox())!
        expect(title.x).toBeGreaterThan(image.x + image.width)
        expect(title.y + title.height).toBeLessThan(
          (await page.locator('header nav').boundingBox())!.y,
        )
        if (process.env.KH_RESPONSIVE)
          await page.screenshot({ path: '.local/landscape.png', animations: 'disabled' })
      }
      if (width === 390) {
        const b = await page.locator('.front .copy small').last().boundingBox()
        expect(b!.y + b!.height).toBeLessThan((await page.locator('header nav').boundingBox())!.y)
      }
    }
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.locator('.front .printLink').focus()
    await page.keyboard.press('ArrowRight')
    await expect(page.locator('.front .action')).toContainText('Onkel')
    await expect(page.locator('.closing .action')).toHaveAttribute(
      'href',
      '/de/patenschaft/' + ids[1],
    )
    await expect(page.locator('.closing .action')).toContainText('Onkel')
    await expect(page.locator('.interactive-paper .letter')).toHaveCount(0)
    await expect(page.locator('.mission + #hauptaktion')).toBeVisible()
    for (const width of [390, 820, 1440]) {
      await page.setViewportSize({ width, height: 960 })
      const campaign = page.locator('#hauptaktion')
      await campaign.scrollIntoViewIfNeeded()
      await expect(campaign.locator('figure')).toBeVisible()
      expect(await campaign.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(
        1,
      )
      await campaign.screenshot({ path: info.outputPath('appeal' + width + '.png') })
    }
    await expect(page.locator('#menu a').nth(1)).toHaveAttribute('href', '/de/aktuelles')
    await expect(page.locator('.rapid')).toHaveCount(0)
    await expect(page.locator('.mission .catalogue')).toBeVisible()
    await page.locator('.current .action').click()
    await expect(page).toHaveURL(/aktionen\/winter$/)
    await capture('project')
    await expect(page.locator('.fundraiser')).toContainText('Warme Plätze')
    await page.locator('header nav .give').click()
    await expect(page).toHaveURL(/helfen#hilfe$/)
    await expect(page.locator('#hilfe')).toBeInViewport()
    // Open the legacy link as a fresh entry. Its redirect returns to the same
    // help document and rewrites the fragment during hydration.
    await page.goto('about:blank')
    await page.goto('/de/helfen#aktionen', { waitUntil: 'domcontentloaded' })
    await expect(page).toHaveURL(/helfen#aktionen$/)
    await expect(page.locator('#aktionen')).toBeInViewport()
    await capture('listing')
    await expect(page.locator('#aktionen h2.campaign-heading')).toHaveCSS('font-family', /Caveat/)
    await expect(page.locator('#aktionen h2.campaign-heading')).toHaveCSS(
      'color',
      'rgb(163, 52, 76)',
    )
    await page.locator('.projects .action').click()
    await expect(page).toHaveURL(/winter#donation$/)
    await expect(page.locator('#donation')).toBeVisible()
    await page.locator('header .brand').click()
    await expect(page).toHaveURL(/\/de$/)
    await page.getByRole('link', { name: 'Alle Katzen kennenlernen', exact: true }).click()
    await expect(page.locator('#catalogue')).toHaveText('Unsere Katzen')
    await expect(page.locator('.post')).toHaveCount(0)
    await page.goto('/de')
    await page.locator('#arbeit a[href$="/peristeri"]').click()
    await page.locator('a[href$="katzen?location=Peristeri"]').click()
    const regional = page.locator('#cat-' + ids[0])
    await regional.click()
    await expect(page.locator('a.back')).toBeVisible()
    await page.goBack()
    await expect(regional).toBeFocused()
    for (const lang of ['en', 'el']) {
      const language = page.locator('footer .toggle')
      await language.click()
      await expect(page.locator('#menu')).toBeHidden()
      await expect(page.locator('#languages a')).toHaveCount(4)
      await page.keyboard.press('Escape')
      await expect(language).toBeFocused()
      await language.click()
      await page.locator('#languages [hreflang=' + lang + ']').click()
      await expect(page).toHaveURL(new RegExp('/' + lang + '/katzen\\?location=Peristeri$'))
      await expect(page.locator('.chips')).toContainText(lang === 'el' ? 'Περιστέρι' : 'Peristeri')
      await expect(page.locator('#cat-' + ids[0])).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
    }
    await page.goto('/de/katzen?q=Luna&location=Patras&order=za')
    const link = page.locator('.grid article h2 a')
    await link.click()
    await page.locator('a.back').click()
    await expect(link).toBeFocused()
    await expect(page).toHaveURL(/q=Luna&location=Patras&order=za#cat-/)
    await link.click()
    await expect(page.locator('a.back')).toBeVisible()
    await page.goBack()
    await expect(page).toHaveURL(/q=Luna&location=Patras&order=za#cat-/)
    await expect(link).toBeFocused()
    await page.locator('header nav .cats').click()
    await expect(page).toHaveURL(/\/de\/katzen$/)
    await expect(page.locator('.count a')).toHaveCount(0)
    await expect(page.locator('.post')).toHaveCount(0)
    await page.locator('#cat-' + ids[0]).click()
    await expect(page.locator('article.detail')).toContainText('Pirate')
    await capture('animal')
    await page.locator('article a.action').click()
    await expect(page.locator('.steps [aria-current=step]')).toContainText('Monatsbeitrag')
    await page.locator('#donation button').click()
    await expect(page).toHaveURL(/anmelden\?sponsor=/)
    await capture('sponsor')
    await expect(page.locator('[data-sponsor-portrait] figcaption')).toContainText('Pirate')
    await expect(page.locator('.steps [aria-current=step]')).toContainText('Zahlung')
    await page.goto('/de/katzen/' + ids[2])
    await page.locator('a[href*="schenken?cat"]').click()
    await expect(page).toHaveURL(/anmelden\?gift=buy&cat=/)
    await expect(page.locator('main')).toContainText('Azhar')
    await capture('giftIntro')
    await login(page, crypto.randomUUID() + '@example.test')
    await expect(page.locator('[name=animal]')).toHaveValue(ids[2])
    await sql`insert into campaigns(id,slug,title,purpose,target,closes,open) values(${example},${example},${'Μια δράση για τις γάτες '.repeat(5)},'Test',1000,now()+interval '1 day',true)`
    await page.goto('/el')
    await expect(page.locator('.rapid')).toHaveCount(0)
    await page.locator('html[data-hydrated=true]').waitFor()
    await page.locator('.front .printLink').focus()
    await page.keyboard.press('ArrowRight')
    const front = page.locator('.front .printLink')
    const selected = await front.getAttribute('href')
    const heart = page.locator('.front .support button[aria-pressed]')
    const doc = await page.evaluate(() => performance.timeOrigin)
    for (const pressed of ['true', 'false']) {
      await heart.click()
      await expect(heart).toHaveAttribute('aria-pressed', pressed)
      expect(await page.evaluate(() => performance.timeOrigin)).toBe(doc)
      await expect(front).toHaveAttribute('href', selected!)
    }
    await expect(page.locator('.current .action')).toHaveAttribute(
      'href',
      '/el/aktionen/' + example,
    )
    await expect(page.locator('.current img')).toHaveCount(0)
    await expect(page.locator('#menu a').nth(1)).toHaveAttribute('href', '/el/aktuelles')
    await page.goto('/el/helfen#aktionen')
    await expect(page.locator('.projects a.action')).toHaveCount(2)
    await capture('help-multiple')
    await expect(page.locator('#aktionen h2.campaign-heading')).toHaveCSS('font-family', /Georgia/)
    await page.locator('.projects a.action[href$="' + example + '#donation"]').click()
    await expect(page.locator('#donation [name=campaign]')).toHaveValue(example)
    await expect(page.locator('main h1')).toHaveCount(1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  } finally {
    await sql`update animals set listed=false where id in ${sql(ids)}`
    await sql`update campaigns set open=true where slug='winter'`
    await sql`update campaigns set open=false where id=${example}`
    await sql.end()
  }
})
test('Guest beneficiary changes invalidate review and bind simulated receipts', async ({
  page,
}, info) => {
  const url = process.env.DATABASE_URL!
  if (!/\/kh_test_[a-f0-9]{32}$/.test(url)) throw Error()
  const sql = postgres(url)
  try {
    const [winter] = await sql`select id from campaigns where slug='winter'`
    await page.goto('/de/spenden')
    await page.locator('html[data-hydrated=true]').waitFor()
    const form = page.locator('#donation')
    await expect(page.locator('main a[href*="/helfen"], main a[href*="/schenken"]')).toHaveCount(0)
    await expect(page.locator('.guest section')).toContainText('keinen Account')
    await expect(form.locator('select')).toHaveCount(0)
    await expect(form.locator('.summary')).toContainText('Warme Plätze')
    await expect(form.locator('[name=receiptEmail]')).toHaveCount(0)
    await form.locator('.without').click()
    for (const [width, height] of [
      [390, 844],
      [1440, 960],
    ]) {
      await page.setViewportSize({ width, height })
      const box = await form.locator('form').boundingBox()
      expect(box!.width).toBeLessThanOrEqual(640)
      expect(box!.x * 2 + box!.width).toBeCloseTo(width, 0)
      expect((await page.locator('main h1').boundingBox())!.x).toBeCloseTo(box!.x, 0)
    }
    await form.locator('[name=amount]').fill('30')
    await page.getByLabel('PayPal').check()
    await expect(form.locator('form')).toHaveAttribute('action', '/de/aktionen/winter')
    await page.locator('header .cats').click()
    await expect(page).toHaveURL(/katzen$/)
    await page.goBack()
    await expect(page).toHaveURL(/spenden$/)
    await expect(form.locator('[name=beneficiary]')).toHaveValue(winter.id)
    await expect(form.locator('[name=amount]')).toHaveValue('30')
    await expect(form.locator('form')).toHaveAttribute('action', '/de/aktionen/winter')
    await form.locator('[name=receiptEmail]').fill('guest@example.test')
    await form.locator('form button').click()
    await form.locator('form button').click()
    const failed = await page.locator('code').innerText()
    execFileSync('pnpm', ['provider', failed, 'failed'])
    await page.reload()
    await expect(page.locator('main h2')).toContainText('Warme Plätze')
    await page.locator('main .action').click()
    await expect(page).toHaveURL(/aktionen\/winter$/)
    await expect(form.locator('[name=campaign]')).toHaveValue(winter.id)
    for (const target of [winter.id, null]) {
      await page.goto('/de/spenden')
      const button = form.locator('form button')
      await form.locator('.without').click()
      if (target) await form.locator('.general').click()
      await expect(form.locator('[name=beneficiary]')).toHaveValue(target ? '' : winter.id)
      await page.locator('[name=receiptEmail]').fill('guest@example.test')
      await page.locator('[name=amount]').fill('30')
      await page.getByLabel('TWINT').check()
      await button.click()
      await form.locator(target ? '.cause:not(.general)' : '.general').click()
      await expect(form.locator('[name=beneficiary]')).toHaveValue(target || '')
      await expect(button).toContainText('Weiter')
      await expect(page.locator('[name=amount]')).toHaveValue('30')
      await button.click()
      await expect(button).toContainText(target ? 'Warme Plätze' : 'Verein')
      if (!target)
        for (const [width, height] of [
          [1440, 960],
          [390, 844],
        ]) {
          await page.setViewportSize({ width, height })
          await page.screenshot({ path: info.outputPath('general' + width + '.png') })
        }
      await button.click()
      const id = await page.locator('code').innerText()
      const [order] = await sql`select campaign,rappen,payer from payment_orders where id=${id}`
      expect(order).toEqual({ campaign: target, rappen: 3000, payer: null })
      execFileSync('pnpm', ['provider', id, 'paid'])
      const [row] =
        await sql`select campaign,amount from ledger join payment_orders on intent=payment_orders.id where intent=${id} and accepted`
      expect(row.campaign).toBe(target)
      expect(Number(row.amount)).toBe(3000)
      if (target) {
        await sql`update campaigns set target=1000 where id=${target}`
        try {
          await page.goto('/de/aktionen/winter')
          await expect(page.locator('progress')).toHaveAttribute('value', '1000')
          await expect(page.locator('.numbers strong')).toContainText('30,00')
          await page.locator('[name=receiptEmail]').fill('guest@example.test')
          await page.locator('[name=amount]').fill('8')
          await page.getByLabel('PayPal').check()
          await button.click()
          const key = await page.locator('[name=key]').inputValue()
          await sql`update campaigns set open=false where id=${target}`
          const response = page.waitForResponse((r) => r.request().method() === 'POST')
          await button.click()
          expect((await response).status()).toBe(400)
          expect(await sql`select from payment_orders where request=${key}`).toHaveLength(0)
        } finally {
          await sql`update campaigns set target=300000,open=true where id=${target}`
        }
      }
      execFileSync('pnpm', ['provider', id, 'refund'])
    }
  } finally {
    await sql.end()
  }
})
