import type { Sql, TransactionSql } from 'postgres'

// Only page addresses from the original public archive. Regional widget IDs were never anchors.
export const previousPages = new Map([
  ['/blog', '/de/katzen'],
  ['/blog/page/1', '/de/katzen'],
  ['/blog/page/2', '/de/katzen'],
  ['/blog/page/3', '/de/katzen'],
  ['/blog/m%C3%B6chtest-du-patein-werden-8', '/de/helfen'],
  ['/kreta', '/de/arbeit/chania'],
  ['/elefsiaathen', '/de/arbeit/peristeri'],
])
export async function previousDestination(db: Sql | TransactionSql, path: string) {
  const key = path.replace(/\/$/, '').replace('%c3%b6', '%C3%B6')
  const page = previousPages.get(key)
  if (page) return page
  if (!/^\/blog\/[a-z0-9-]{1,140}$/.test(key)) return
  const matches = await db`select a.id from animal_origin o join animals a on a.id=o.animal
 join profiles p on p."animalId"=a.id
 where o.origin='archive' and o.source=${'https://www.katzenherz.ch' + key}
 and a.listed and not a.memorial and p.current and p."publishedAt" is not null
 and public_animal('profile',a.id,p.id,false) limit 2`
  if (matches.length === 1) return '/de/katzen/' + matches[0].id
}
