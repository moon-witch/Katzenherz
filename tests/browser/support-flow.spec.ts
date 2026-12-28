import { test, expect, type Page } from '@playwright/test'
import postgres from 'postgres'
import { login } from './login'

async function layouts(page: Page, screen: string) {
  await page.locator('html[data-hydrated=true]').waitFor()
  await page.evaluate(() => document.fonts.ready)
  for (const width of [1440, 820, 320, 390]) {
    await page.setViewportSize({ width, height: width === 820 ? 1180 : width === 1440 ? 960 : 844 })
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    if (process.env.KH_RESPONSIVE)
      await page.screenshot({
        path: test.info().outputPath(screen + width + '.png'),
        animations: 'disabled',
      })
  }
}

test('About and help lead to a filtered sponsorship with the chosen monthly amount after login', async ({
  page,
}) => {
  await page.goto('/de/verein')
  await layouts(page, 'about')
  await expect(page.locator('.person')).toHaveCount(3)
  await page.locator('.invitation .action').click()
  await layouts(page, 'help')
  await page.locator('.jump').click()
  await expect(page).toHaveURL(/helfen#hilfe$/)
  await expect(page.locator('#hilfe h2')).toBeInViewport()
  await page.locator('.tiles a').first().click()
  const step = page.locator('.steps [aria-current=step]')
  await expect(step).toContainText('Patenkatze')
  await layouts(page, 'cats')
  await page.locator('.filters [name=q]').fill('Luna')
  await expect(page).toHaveURL(/patenschaft\?.*q=Luna/)
  await page.locator('.albumCard a[href*="/patenschaft/"]').first().click()
  await expect(step).toContainText('Monatsbeitrag')
  await layouts(page, 'tiers')
  await expect(page.locator('[name=tier]')).toHaveCount(4)
  await page.locator('[name=tier]').last().check()
  await page.locator('[name=monthly]').fill('28,50')
  await page.locator('#donation button').click()
  await expect(step).toContainText('Zahlung')
  await login(page, crypto.randomUUID() + '@example.test')
  await expect(page.locator('[name=monthly]')).toHaveValue('28.50')
  await expect(step).toContainText('Zahlung')
  await expect(page.locator('[name=consent]')).not.toBeChecked()
  await layouts(page, 'payment')
  await page.locator('#donation a').first().click()
  await expect(step).toContainText('Monatsbeitrag')
  await expect(page.locator('[name=monthly]')).toHaveValue('28.50')
  await page.locator('#donation button').click()
  await expect(page.locator('.sponsor-flight')).toBeVisible()
  await expect(page.locator('.sponsor-flight')).toHaveCount(0)
  await expect(page.locator('[data-sponsor-portrait] figcaption')).toContainText('Luna')
  await page.locator('[name=consent]').check()
  await page.getByLabel('TWINT').check()
  await page.locator('#donation button').click()
  await expect(page).toHaveURL(/\/beitrag\//)
  await expect(page.locator('main')).toContainText('28,50')
})
test('Donations switch summary and keep the selected campaign through account creation', async ({
  page,
}) => {
  const url = process.env.DATABASE_URL!
  if (!/\/kh_test_[a-f0-9]{32}$/.test(url)) throw Error()
  const sql = postgres(url)
  const id = crypto.randomUUID()
  const pin = crypto.randomUUID()
  try {
    await sql`insert into campaigns(id,slug,title,purpose,target,closes,open) values(${id},${id},'Futter für Athen','Eine Woche Futter',10000,now()+interval '1 day',true)`
    await page.goto('/de/spenden')
    await layouts(page, 'give')
    const summary = page.locator('.causes .summary')
    await expect(summary).toContainText('Eine Woche Futter')
    await sql`insert into kai_compositions(id,actor,selection,published)
      select ${pin},s."userId",jsonb_build_object('campaign',c.id,'story',null,'chania',null,'peristeri',null),now()
      from campaigns c cross join staff s where c.slug='winter' and s.active limit 1`
    await page.reload()
    await page.locator('html[data-hydrated=true]').waitFor()
    await expect(summary).toContainText('wetterfeste')
    await page.locator('.causes select').selectOption(id)
    await expect(summary).toContainText('Eine Woche Futter')
    await page.reload()
    await page.locator('html[data-hydrated=true]').waitFor()
    await expect(summary).toContainText('Eine Woche Futter')
    await page.locator('.general').click()
    await expect(page.locator('.fold')).toBeHidden()
    const campaign = page.locator('.campaign button')
    await expect(campaign).toHaveAttribute('aria-pressed', 'false')
    await expect(campaign).toContainText('Futter für Athen')
    await campaign.click()
    await expect(campaign).toHaveAttribute('aria-pressed', 'true')
    await expect(summary).toBeVisible()
    await page.locator('.general').click()
    await page.locator('.causes select').selectOption(id)
    await expect(summary).toContainText('Eine Woche Futter')
    await page.locator('.account .action').click()
    await expect(page.locator('.access-form input[name=email]')).toBeEditable()
    await login(page, crypto.randomUUID() + '@example.test')
    await expect(page.locator('#donation form')).toHaveAttribute('action', '/de/aktionen/' + id)
    await expect(summary).toContainText('Eine Woche Futter')
    await expect(page.locator('[name=receiptEmail]')).toHaveCount(0)
  } finally {
    await sql`delete from kai_compositions where id=${pin}`
    await sql`update campaigns set open=false where id=${id}`
    await sql.end()
  }
})

test('Chosen portrait travels from the album to the amount and account steps', async ({
  page,
}, info) => {
  test.setTimeout(65000)
  const flight = page.locator('dialog.sponsor-flight')
  for (const width of [390, 820, 1440]) {
    await page.setViewportSize({ width, height: width === 820 ? 1180 : 900 })
    await page.goto('/de/patenschaft')
    await page.locator('html[data-hydrated=true]').waitFor()
    const card = page.locator('.albumCard:has(a[href*="/patenschaft/"])').first()
    await card.scrollIntoViewIfNeeded()
    await card
      .locator('.picture img')
      .first()
      .evaluate((el: HTMLImageElement) => el.decode())
    await card.locator('h2 a').click()
    await expect(flight).toBeVisible()
    await expect(flight.locator('.greeting')).toContainText('freut sich schon auf dich!')
    await expect(flight.locator('.greeting')).toHaveCSS('opacity', '1')
    const box = await flight.locator('img').boundingBox()
    expect(box!.x + box!.width / 2).toBeCloseTo(width / 2, 0)
    const wiggle = await flight.locator('img').evaluate(
      (img) =>
        img
          .getAnimations()
          .find((a) => a.playState === 'running')
          ?.effect?.getTiming().duration,
    )
    expect(wiggle).toBe(1500)
    if (process.env.KH_RESPONSIVE)
      await page.screenshot({ path: info.outputPath('hello' + width + '.png') })
    if (width === 390) await flight.click()
    if (width === 820) await page.keyboard.press('Escape')
    await expect(flight).toHaveCount(0)
    const greeting = page.locator('[data-sponsor-portrait] figcaption')
    await expect(greeting).toBeInViewport()
    const message = await greeting.innerText()
    await expect(page.locator('.steps [aria-current=step]')).toContainText('Monatsbeitrag')
    if (process.env.KH_RESPONSIVE)
      await page.screenshot({ path: info.outputPath('amount' + width + '.png') })
    await page.locator('#donation button').click()
    await expect(flight).toBeVisible()
    // Compare both layers while they overlap, before the overlay fades away.
    const landing = await flight.evaluate(async (dialog) => {
      while (dialog.isConnected && !dialog.classList.contains('landed'))
        await new Promise(requestAnimationFrame)
      const portrait = document.querySelector('[data-sponsor-portrait]')!
      return [
        ['img', 'img'],
        ['.greeting', 'figcaption'],
      ].map(([moving, fixed]) => {
        const a = dialog.querySelector(moving)!.getBoundingClientRect()
        const b = portrait.querySelector(fixed)!.getBoundingClientRect()
        return Math.max(
          Math.abs(a.x - b.x),
          Math.abs(a.y - b.y),
          Math.abs(a.width - b.width),
          Math.abs(a.height - b.height),
        )
      })
    })
    expect(Math.max(...landing), 'image and greeting landing offsets: ' + landing).toBeLessThan(1)
    await expect(flight).toHaveCount(0)
    await expect(page).toHaveURL(/anmelden.*sponsor=/)
    await expect(greeting).toHaveText(message)
    await expect(greeting).toBeInViewport()
    if (process.env.KH_RESPONSIVE)
      await page.screenshot({ path: info.outputPath('account' + width + '.png') })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  }
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/de/patenschaft')
  await page.locator('html[data-hydrated=true]').waitFor()
  await page.locator('.albumCard a[href*="/patenschaft/"]').first().click()
  await expect(page.locator('[data-sponsor-portrait]')).toBeVisible()
  await expect(flight).toHaveCount(0)
})

test('Catalogue profiles start the same portrait journey with a centred gift link', async ({
  page,
}) => {
  test.setTimeout(45000)
  for (const width of [390, 820, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/de/katzen?q=Luna')
    await page.locator('.albumCard h2 a').first().click()
    await page.locator('html[data-hydrated=true]').waitFor()
    await page.locator('.detail .picture img').evaluate((img: HTMLImageElement) => img.decode())
    const offer = await page.locator('#offer').boundingBox()
    const gift = await page.locator('#offer .gift').boundingBox()
    expect(gift!.x + gift!.width / 2).toBeCloseTo(offer!.x + offer!.width / 2, 0)
    await page.getByText('Patenschaft übernehmen').click()
    const flight = page.locator('dialog.sponsor-flight')
    await expect(flight.locator('.greeting')).toContainText('Luna freut sich schon auf dich!')
    await expect(flight.locator('.greeting')).toHaveCSS('opacity', '1')
    await expect(flight).toHaveCount(0)
    await expect(page.locator('.steps [aria-current=step]')).toContainText('Monatsbeitrag')
    await expect(page.locator('[data-sponsor-portrait] figcaption')).toBeInViewport()
  }
})
