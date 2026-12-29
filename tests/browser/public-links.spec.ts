import { test, expect } from '@playwright/test'
import postgres from 'postgres'
import { locales } from '../../src/lib/i18n'
import { previousPages } from '../../src/lib/server/publicLinks'
test('archived German links go directly to published equivalents and stay out of navigation', async ({
  page,
  request,
}) => {
  const url = process.env.DATABASE_URL!
  if (!/\/kh_test_[a-f0-9]{32}$/.test(url)) throw Error('Use pnpm e2e')
  const db = postgres(url)
  const id = crypto.randomUUID()
  const slug = '/blog/aizac'
  try {
    await db`insert into animals(id,name,sex,"locationId",listed,available) select ${id},'Aizac','m',id,true,false from locations where name='Patras'`
    await db`insert into profiles("animalId",author,story,"publishedAt",current) select ${id},"userId",'Test',now(),true from staff where active`
    await db`insert into animal_origin(animal,origin,source)values(${id},'archive',${'https://www.katzenherz.ch' + slug})`
    const links = new Map(previousPages)
    links.set(slug, '/de/katzen/' + id)
    const sitemap = await (await request.get('/sitemap.xml')).text()
    for (const [source, target] of links) {
      const response = await request.get(source + '?preview=1', { maxRedirects: 0 })
      expect(response.status()).toBe(301)
      expect(response.headers().location).toBe(target)
      expect((await request.get(target, { maxRedirects: 0 })).status()).toBe(200)
      expect(sitemap).not.toContain(source + '</loc>')
    }
    const head = await request.head(slug, { maxRedirects: 0 })
    expect(head.status()).toBe(301)
    expect(head.headers().location).toBe('/de/katzen/' + id)
    for (const existing of ['/', '/spenden'])
      expect((await request.get(existing, { maxRedirects: 0 })).status()).toBe(200)
    await page.goto('/en/katzen')
    await page.goto(slug)
    await expect(page).toHaveURL(new RegExp('/de/katzen/' + id + '$'))
    await page.reload()
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
      'href',
      new RegExp('/de/katzen/' + id + '$'),
    )
    await db`update animals set listed=false where id=${id}`
    for (const path of [
      slug,
      '/blog/development-only',
      '/blog/page/4',
      '/de/blog/aizac',
      '/blog/aizac/other',
    ])
      expect((await request.get(path, { maxRedirects: 0 })).status()).toBe(404)
    expect((await request.post('/kreta', { maxRedirects: 0 })).status()).not.toBe(301)
  } finally {
    await db`delete from profiles where "animalId"=${id}`
    await db`delete from animals where id=${id}`
    await db.end()
  }
})

test('retired development routes have no redirects or login handoffs', async ({ request }) => {
  for (const prefix of ['', ...locales.map((locale) => '/' + locale)]) {
    for (const path of [
      '/arbeit',
      '/aktionen',
      '/mein-bereich/geschenke',
      '/mein-bereich/benachrichtigungen',
      '/mein-bereich/wirkung',
      '/mein-bereich/fragen/00000000-0000-4000-8000-000000000010',
    ]) {
      const response = await request.get(prefix + path, { maxRedirects: 0 })
      expect(response.status(), prefix + path).toBe(404)
    }
  }
})
