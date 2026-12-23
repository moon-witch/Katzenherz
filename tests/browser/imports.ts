import { expect, type Page, type TestInfo } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import postgres from 'postgres'
export async function importJourney(page: Page, visitor: Page, info: TestInfo) {
  const sql = postgres(process.env.DATABASE_URL!)
  const path = '/de/admin/instagram'
  const match = page.locator('[name=match]'),
    region = page.locator('[name=region]')
  const open = page.getByRole('button', { name: 'Entwurf öffnen' })
  try {
    expect((await visitor.request.get(path)).status()).toBe(403)
    await page.goto(path + '?assistant=1')
    await expect(page.locator('.candidate')).toContainText('Elio')
    await page.locator('section figure img').evaluate((img: HTMLImageElement) => img.decode())
    for (const width of [1440, 320, 768, 1024, 390]) {
      await page.setViewportSize({ width, height: width === 1440 ? 960 : 844 })
      await page.evaluate(() => document.fonts.ready)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      if ([1440, 390].includes(width))
        await page.screenshot({ path: info.outputPath('imports' + width + '.png') })
    }
    await region.selectOption('Athen')
    await open.click()
    await expect(page.getByRole('alert')).toContainText('Tier und Ort')
    await region.selectOption('Patras')
    await open.click()
    await expect(page.locator('.taskcard')).toHaveAttribute('data-path', /admin\?task=/)
    await expect(page.locator('article.draft')).toContainText('Gänseblümchen')
    await page.goto(path + '?assistant=1')
    await expect(match).toHaveValue('')
    const luna = '00000000-0000-4000-8000-000000000010'
    await match.selectOption(luna)
    await region.selectOption('Athen')
    await page.locator('[name=position]').selectOption('1')
    await expect(page.locator('section figure img')).toHaveAttribute('src', '/photos/pirate.webp')
    await page.locator('[name=target]').selectOption('public')
    await page.locator('[name=split]').check()
    await open.click()
    await expect(page.locator('.taskcard')).toHaveAttribute('data-path', /admin\/inhalte\//)
    await expect(page.locator('[name=source]')).toHaveValue(/IG-052/)
    await expect(page.locator('[name=rights]')).not.toBeChecked()
    await page.goto(path + '?assistant=1')
    await match.selectOption('00000000-0000-4000-8000-000000000013')
    await region.selectOption('Patras')
    await open.click()
    await expect(page.locator('.taskcard')).toHaveAttribute('data-path', /admin\?task=/)
    await sql`update instagram_account set denied=true`
    await page.goto(path + '?assistant=1')
    await expect(page.getByRole('alert')).toContainText('Zugriff verweigert')
    await expect(page.getByText('Manuell hochladen')).toBeVisible()
    await page.locator('[name=reconnect]').click()
    await expect(page.locator('[name=reconnect]')).toHaveCount(0)
    await expect(page.locator('main video')).toBeVisible()
    await match.selectOption(luna)
    await region.selectOption('Athen')
    await page.locator('[name=split]').check()
    await open.click()
    await expect(page.locator('.taskcard')).toHaveAttribute('data-path', /admin\?task=/)
    execFileSync('pnpm', ['worker', '--drain'])
    expect(
      (
        await sql`select u.playback from supporter_updates u join instagram_targets t on u.id=t.draft where t.source='IG-053' and u.published is null`
      )[0].playback,
    ).toBeTruthy()
    await page.goto(path + '?assistant=1')
    await match.selectOption(luna)
    await region.selectOption('Athen')
    await open.click()
    await expect(page.getByRole('alert')).toContainText('bereits einen Entwurf')
    await page.locator('[name=ignore]').click()
    await expect(page.locator('.taskcard [role=status]')).toContainText('verworfen')
    await expect(page.locator('.receipt').last()).toContainText('Beitrag übersprungen')
    await page.getByText('Testdaten synchronisieren').click()
    await expect(page.getByText('Keine offenen Beiträge.')).toBeVisible()
    expect((await sql`select * from instagram_posts`).length).toBe(3)
    expect((await sql`select * from instagram_targets`).length).toBe(4)
    expect(
      (
        await sql`select * from instagram_targets t join supporter_updates u on t.draft=u.id where u.published is null and u.approval is null and u.photo is not null`
      ).length,
    ).toBe(2)
    expect(
      (
        await sql`select * from instagram_targets t join story_revisions r on t.draft=r.entry where r.published is null and r.approval is null and t.position=1`
      ).length,
    ).toBe(1)
  } finally {
    await sql.end()
  }
}
