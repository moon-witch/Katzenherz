import { locales } from '$lib/i18n'
import { publicPaths } from '$lib/search'
import type { RequestHandler } from './$types'
export const GET: RequestHandler = async ({ locals }) => {
  const sql = locals.db.$client
  const rows = await sql<{ path: string }[]>`
 select '/katzen/'||a.id as path from animals a join profiles p on p."animalId"=a.id
 where a.listed and not a.memorial and p.current and p."publishedAt" is not null
 and (${locals.fixtures} or p.id not between '00000000-0000-4000-8000-000000000020' and '00000000-0000-4000-8000-000000000025')
 union select '/aktuelles/'||entry from published_stories
 union select '/erinnerung/'||m.animal from memorials m join animals a on a.id=m.animal where m.published is not null and a.memorial
 union select '/aktionen/'||slug from campaigns where released is not null and (slug<>'winter' or revision is not null)
 order by path`
  const paths = [
    ...publicPaths,
    ...rows.map(({ path }) => path.split('/').map(encodeURIComponent).join('/')),
  ]
  const urls = paths.flatMap((path) =>
    locales.map((lang) => '<url><loc>' + locals.origin + '/' + lang + path + '</loc></url>'),
  )
  return new Response(
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      urls.join('\n') +
      '\n</urlset>',
    { headers: { 'content-type': 'application/xml; charset=utf-8' } },
  )
}
