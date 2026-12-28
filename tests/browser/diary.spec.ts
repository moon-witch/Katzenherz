import { test, expect } from '@playwright/test'
import postgres from 'postgres'
test.use({ serviceWorkers: 'block' })
test('Diary keeps search, archive order and reading position across batches', async ({ page }) => {
  const url = process.env.DATABASE_URL!
  if (!/\/kh_test_[a-f0-9]{32}$/.test(url)) throw Error('Use pnpm e2e')
  const sql = postgres(url)
  const ids = Array.from({ length: 28 }, () => crypto.randomUUID())
  try {
    for (const [i, id] of ids.entries()) {
      const content = {
        title: 'Diary ' + i,
        story: 'Eine Geschichte von Piroska.',
        location: i < 26 ? 'Chania' : 'Peristeri',
        byline: 'KatzenHerz',
        source: i === 0 ? '' : 'https://www.katzenherz.ch/kreta#' + id,
        translations: {},
        alt: '',
        caption: '',
      }
      await sql`insert into story_revisions(entry,author,content,approval,review,published)select ${id},"userId",${sql.json(content)},gen_random_uuid(),'{}',now() from staff where active limit 1`
      if (i) await sql`update story_origin set archived=true where entry=${id}`
    }
    await page.goto('/de/aktuelles?q=Diary')
    await page.locator('html[data-hydrated=true]').waitFor()
    const cards = page.locator('.diary .story')
    await expect(cards).toHaveCount(12)
    await expect(cards.first().locator('h3')).toHaveText('Diary 0')
    await expect(page.locator('.tabby')).toHaveCount(0)
    await page.route('**/aktuelles/batch?*', (route) => route.fulfill({ status: 503 }), {
      times: 1,
    })
    const bottom = () => page.evaluate(() => scrollTo(0, document.body.scrollHeight))
    await bottom()
    await page.locator('.end button').click()
    await expect(cards).toHaveCount(24)
    await bottom()
    await expect(cards).toHaveCount(28)
    await page.evaluate(() => document.fonts.ready)
    await cards.last().evaluate((node) => node.scrollIntoView({ block: 'center' }))
    await cards.last().evaluate(async (node) => {
      await Promise.all(node.getAnimations().map((animation) => animation.finished))
    })
    const y = await page.evaluate(() => scrollY)
    await cards.last().click()
    await expect(page.locator('h1')).toHaveText(/Diary/)
    await page.goBack()
    await expect(cards).toHaveCount(28)
    await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(y, 0)
    await page.evaluate(() => window.scrollTo(0, 900))
    const toolbar = page.locator('#stories')
    await expect(toolbar).toBeInViewport({ ratio: 1 })
    await page.evaluate(() => window.scrollBy(0, -100))
    await expect(toolbar).toBeInViewport({ ratio: 1 })
    // Keep the response pending to verify selection and scrolling begin together.
    let release!: () => void
    const response = new Promise<void>((resolve) => {
      release = resolve
    })
    await page.route(/aktuelles\/__data\.json.*filter=athens/, async (route) => {
      await response
      await route.continue()
    })
    const athens = page.locator('.topics a').nth(2)
    try {
      await athens.click({ noWaitAfter: true })
      await expect(athens).toHaveAttribute('aria-current', 'true')
      await expect(page.locator('.entries')).toHaveAttribute('aria-busy', 'true')
      await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(790)
      await expect(cards).toHaveCount(28)
    } finally {
      release()
    }
    await expect(cards).toHaveCount(2)
    await expect(page.locator('.diary')).not.toHaveAttribute('data-scrolling')
    await expect(cards.first()).toBeInViewport()
    await expect
      .poll(
        async () =>
          (await cards.first().boundingBox())!.y -
          (await toolbar.boundingBox())!.y -
          (await toolbar.boundingBox())!.height,
      )
      .toBeGreaterThanOrEqual(-1)
    await page.locator('.diary input[type=search]').fill('NoMatchDiary')
    await page.locator('.diary form button').click()
    await expect(cards).toHaveCount(0)
    await expect(page.locator('.diary')).not.toHaveAttribute('data-scrolling')
    await page.locator('.end a').click()
    await expect(cards.first()).toBeVisible()
    await expect(page.locator('.support')).toHaveCount(1)
    await page.goto('/de/aktuelles?q=Diary')
    await page.locator('html[data-hydrated=true]').waitFor()
    const lead = crypto.randomUUID()
    ids.push(lead)
    await sql`insert into story_revisions(entry,author,content,approval,review,published) select ${lead},"userId",'{"title":"Diary new","story":"Neu","translations":{},"location":"Chania","source":"","byline":"Team"}',gen_random_uuid(),'{}',now() from staff where active limit 1`
    await bottom()
    await page.getByText('Liste geändert · Aktualisieren').click()
    await expect(cards.first()).toContainText('Diary new')
    await bottom()
    await expect(cards).toHaveCount(29)
  } finally {
    await sql`delete from story_revisions where entry in ${sql(ids)}`
    await sql.end()
  }
})
