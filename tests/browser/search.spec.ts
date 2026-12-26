import { test, expect } from '@playwright/test'
import { publicPaths } from '../../src/lib/search'
import { locales } from '../../src/lib/i18n'
import postgres from 'postgres'
test('Public discovery is server rendered and excludes unpublished and personal data', async ({
  page,
  request,
}) => {
  const url = process.env.DATABASE_URL!
  if (!/\/kh_test_[a-f0-9]{32}$/.test(url)) throw Error('Use pnpm e2e')
  const sql = postgres(url)
  const entry = crypto.randomUUID(),
    draft = crypto.randomUUID()
  try {
    const story = {
      title: 'Test </script><script>window.injected=true</script>',
      location: 'Chania',
      story: 'Nur öffentlich freigegebene Fakten.',
      byline: 'KatzenHerz',
      source: 'https://www.katzenherz.ch/changed-source',
      translations: { en: { title: 'A test in Chania', story: 'Public facts only.' } },
    }
    await sql`insert into story_revisions(entry,author,content,approval,review,published)select ${entry},"userId",${sql.json(story)},gen_random_uuid(),'{}',now() from staff where active limit 1`
    await sql`insert into story_revisions(entry,author,content)select ${draft},"userId",${sql.json(story)} from staff where active limit 1`
    await sql`update story_origin set archived=true,imported=now() where entry=${entry}`
    const map = await (await request.get('/sitemap.xml')).text()
    expect(map).not.toMatch(/admin|anmelden|mein-bereich|winter|einladung|beitrag/)
    expect(map).not.toContain(draft)
    expect(map).not.toContain('/schenken')
    expect(await (await request.get('/robots.txt')).text()).toContain('/sitemap.xml')
    for (const lang of locales) {
      expect(map).toContain('/' + lang + '/aktuelles/' + entry)
      for (const path of publicPaths) {
        const route = '/' + lang + path
        expect(map).toContain(route + '</loc>')
        const res = await request.get(route + '?ref=test')
        expect(res.status(), route).toBe(200)
        const html = (await res.text()).split('</head>')[0]
        expect(html.match(/<title>/g), route).toHaveLength(1)
        expect(html, route).toContain('name="description"')
        expect(html, route).toContain('rel="canonical" href="http://localhost:54173' + route + '"')
        expect(html.match(/rel="alternate"/g), route).toHaveLength(4)
        expect(html, route).toContain('property="og:image"')
        const graph = JSON.parse(
          html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)?.[1] ?? '{}',
        )
        expect(graph['@graph'][2].url).toBe('http://localhost:54173' + route)
      }
    }
    await page.goto('/de/aktuelles/' + entry)
    expect(await page.evaluate(() => Reflect.get(window, 'injected'))).toBeUndefined()
    await expect(page).toHaveTitle(/Test <\/script>/)
    const ld = page.locator('script[type="application/ld+json"]')
    const article = JSON.parse(await ld.innerText())['@graph'][3]
    expect(article.headline).toContain('</script>')
    expect(article.datePublished).toBeUndefined()
    await sql`update story_origin set original='2021-06-02' where entry=${entry}`
    await page.goto('/en/aktuelles/' + entry)
    expect(JSON.parse(await ld.innerText())['@graph'][3].datePublished).toBe('2021-06-02')
    await expect(page.locator('meta[name=description]')).toHaveAttribute(
      'content',
      'Public facts only.',
    )
    await page.locator('header a.cats').click()
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', /\/en\/katzen$/)
    await expect(page).toHaveTitle('Our cats · KatzenHerz')
    await expect(ld).toHaveCount(1)
    expect(await ld.textContent()).not.toContain('Public facts')
    for (const path of [
      '/de?homePreview=123',
      '/de/katzen?q=test',
      '/de/anmelden',
      '/de/schenken',
      '/de/aktuelles/' + draft,
    ]) {
      await page.goto(path)
      await expect(page.locator('head title')).toHaveCount(1)
      await expect(page).toHaveTitle(/.+ · KatzenHerz$/)
      await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/)
      await expect(
        page.locator(
          'link[rel=canonical],link[rel=alternate],meta[property="og:title"],script[type="application/ld+json"]',
        ),
      ).toHaveCount(0)
    }
  } finally {
    await sql`delete from story_revisions where entry in (${entry},${draft})`
    await sql.end()
  }
})
