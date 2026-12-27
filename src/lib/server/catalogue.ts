import { catalogueCoats } from './animals/catalogueCoats'
import { effectiveProfiles } from './animals/profileOptions'
import type { Locale } from '../i18n'
import { searchSuffix, searchValues } from '../navigation/browse'
import { sql, and, eq, inArray, isNotNull } from 'drizzle-orm'
import {
  animals as a,
  profiles as p,
  publications as r,
  locations as l,
  favourites as f,
} from './schema'
import { error, redirect } from '@sveltejs/kit'
import type { RequestEvent } from '@sveltejs/kit'
import { z } from 'zod'
type Query = {
  filters?: Record<string, string>
  limit?: number
  offset?: number
  places?: string[]
  id?: string
  ids?: string[]
  excerpts?: boolean
  featured?: boolean
  savedOnly?: boolean
  availableOnly?: boolean
}
// Imported profiles predate colour metadata. Use their reviewed coat until an editor overrides it.
const coat = sql<
  string | null
>`coalesce(${r.content}->>'coat', ${JSON.stringify(catalogueCoats)}::jsonb ->> ${a.id}::text, ${r.content}->>'detectedCoat')`
const age = sql`extract(year from age((now() at time zone 'Europe/Zurich')::date,${a.birth}))`
const ageBand = sql`case when ${a.birth} is null then 'unknown' when ${age}<=5 then 'young' when ${age}<=9 then 'adult' else 'senior' end`
function published(fixtures: boolean) {
  return and(
    sql`public_animal('profile',${a.id},${p.id},${fixtures === true})`,
    eq(a.listed, true),
    eq(a.memorial, false),
    eq(p.current, true),
    isNotNull(p.publishedAt),
  )
}
function sortBy(v: Record<string, string>) {
  const byAge = v.order === 'old' || v.order === 'young'
  const sort = byAge ? sql`${a.birth}` : sql`lower(${a.name})`
  return sql`${sort} ${v.order === 'young' || v.order === 'za' ? sql`desc` : sql`asc`} nulls last`
}
// Use the same visibility, member favourites and sort order for every batch.
export function browseIndex({ db, fixtures, member }: App.Locals, v: Record<string, string>) {
  return db
    .select({
      id: a.id,
      name: a.name,
      photo: p.photo,
      available: a.available,
      age: ageBand.mapWith(String),
      sex: a.sex,
      location: l.name,
      color: coat,
      need: a.needs,
      saved: sql<boolean>`${f.userId} is not null`,
    })
    .from(a)
    .innerJoin(p, eq(a.id, p.animalId))
    .leftJoin(r, eq(r.revision, p.id))
    .innerJoin(l, eq(a.locationId, l.id))
    .leftJoin(
      f,
      and(eq(f.animalId, a.id), eq(f.userId, member ?? '00000000-0000-0000-0000-000000000000')),
    )
    .where(
      and(
        published(fixtures),
        v.q ? sql`strpos(lower(coalesce(${a.name},'')),lower(${v.q}))>0` : undefined,
      ),
    )
    .orderBy(sortBy(v), a.id)
}
function facets(v: Record<string, string>) {
  return and(
    v.q ? sql`strpos(lower(coalesce(${a.name},'')),lower(${v.q}))>0` : undefined,
    v.sex ? eq(a.sex, v.sex) : undefined,
    v.location ? sql`lower(${l.name})=lower(${v.location})` : undefined,
    v.color ? sql`${coat}=${v.color}` : undefined,
    v.need ? sql`${v.need}=any(${a.needs})` : undefined,
    v.age ? sql`${ageBand}=${v.age}` : undefined,
  )
}
export function albumKeys(
  db: Pick<App.Locals['db'], 'select' | '$with' | 'with'>,
  fixtures: boolean,
  v: Record<string, string>,
  after: string | null,
  limit: number,
) {
  const order = sql`${sortBy(v)},${a.id}`
  const ordered = db.$with('ordered').as(
    db
      .select({
        id: a.id,
        position: sql<number>`row_number() over(order by ${order})`.as('pos'),
        total: sql<number>`count(*) over()::int`.as('n'),
        profile: sql<string>`${p.id}`.as('profile'),
      })
      .from(a)
      .innerJoin(p, eq(a.id, p.animalId))
      .leftJoin(r, eq(r.revision, p.id))
      .innerJoin(l, eq(a.locationId, l.id))
      .where(and(published(fixtures), facets(v))),
  )
  return db
    .with(ordered)
    .select({
      id: ordered.id,
      total: ordered.total,
      revision: sql<string>`(select md5(string_agg(id::text||profile::text,',' order by pos)) from ordered)`,
    })
    .from(ordered)
    .where(after ? sql`${ordered.position}>(select pos from ordered where id=${after})` : undefined)
    .orderBy(ordered.position)
    .limit(limit)
}
export function catalogue(
  {
    db,
    member,
    locale,
    fixtures,
  }: Pick<App.Locals, 'member' | 'locale' | 'fixtures'> & { db: Pick<App.Locals['db'], 'select'> },
  options: Query = {},
) {
  const v = options.filters ?? {}
  const rank = sql`coalesce((${r.content}->>'featured')::int,0)`

  const translation = sql`case when ${p.languages}->>${locale}::text='approved' then ${r.content}->'translations'->${locale}::text end`
  const language = sql<Locale>`case when (${translation}) is null then 'de' else ${locale}::text end`
  const personality = sql<
    string | null
  >`coalesce(nullif((${translation})->>'personality',''),${r.content}->>'personality')`
  const curated = sql`nullif(trim(${personality}),'') is not distinct from cc.baseline`
  return db
    .select({
      total: sql<number>`count(*) over()::int`,
      id: a.id,
      headline: sql<
        string | null
      >`case when (${translation}) is null then ${r.content}->>'headline' else (${translation})->>'headline' end`,
      caregiver: sql<string | null>`${r.content}->>'caregiver'`,
      featured: sql<number>`coalesce((${r.content}->>'featured')::int,0)`,
      name: a.name,
      location: l.name,
      sex: a.sex,
      birth: a.birth,
      needs: a.needs,
      available: a.available,
      language,
      summary: sql<string | null>`case when ${curated} then cc.summary end`,
      lead: sql<
        string | null
      >`case when ${curated} and ${a.name} is not null then replace(cc.lead,'{name}',${a.name}) end`,
      alternate: sql<
        string | null
      >`(select alternate from curated_cards where animal=${a.id} and locale='de')`,
      story: options.excerpts
        ? sql<string>`left(coalesce((${translation})->>'story',${p.story}),240)`
        : options.filters || options.availableOnly || options.places
          ? sql<string>`''`
          : sql<string>`coalesce((${translation})->>'story',${p.story})`,
      photo: p.photo,
      alt: sql<string | null>`coalesce((${translation})->>'alt',${p.alt})`,
      caption: sql<string | null>`coalesce((${translation})->>'caption',${r.content}->>'caption')`,
      personality,
      saved: sql<boolean>`${f.userId} is not null`,
    })
    .from(a)
    .innerJoin(p, eq(a.id, p.animalId))
    .leftJoin(sql.raw(effectiveProfiles + ' as profile_publications'), eq(r.revision, p.id))
    .leftJoin(sql`curated_cards cc`, sql`cc.animal=${a.id} and cc.locale=${language}`)
    .innerJoin(l, eq(a.locationId, l.id))
    .leftJoin(
      f,
      and(eq(f.animalId, a.id), eq(f.userId, member ?? '00000000-0000-0000-0000-000000000000')),
    )
    .where(
      and(
        options.savedOnly ? isNotNull(f.userId) : undefined,
        options.availableOnly ? eq(a.available, true) : undefined,
        options.id ? eq(a.id, options.id) : undefined,
        options.featured ? sql`${rank}>0 and ${a.available} and ${p.photo} is not null` : undefined,
        options.places
          ? sql`${a.available} and lower(${l.name}) in ${options.places.map((place) => place.toLowerCase())}`
          : undefined,
        options.ids ? inArray(a.id, options.ids) : undefined,
        facets(v),
        published(fixtures),
      ),
    )
    .orderBy(options.featured ? rank : options.filters || options.places ? sortBy(v) : a.id, a.id)
    .limit(options.limit ?? 2147483647)
    .offset(options.offset ?? 0)
}
export async function save(locals: App.Locals, id: string) {
  if (!locals.member) error(403)
  if (!(await catalogue(locals, { id })).some((cat) => cat.id === id)) error(404)
  await locals.db.insert(f).values({ userId: locals.member, animalId: id }).onConflictDoNothing()
}
export async function toggle({ locals, request, url }: RequestEvent) {
  const data = await request.formData()
  const id = z.uuid().safeParse(data.get('id'))
  if (!id.success) error(400)
  if (!locals.member) {
    const context = searchSuffix(searchValues(url.searchParams))
    redirect(
      303,
      locals.prefix + '/anmelden?save=' + id.data + (context ? '&' + context.slice(1) : ''),
    )
  }
  if (data.has('remove'))
    await locals.db.delete(f).where(and(eq(f.animalId, id.data), eq(f.userId, locals.member)))
  else await save(locals, id.data)
}

export type Cat = Awaited<ReturnType<typeof catalogue>>[number]
export function featured(cats: Cat[]) {
  return cats
    .filter((cat) => cat.featured > 0 && cat.photo && cat.available)
    .sort((a, b) => a.featured - b.featured || a.id.localeCompare(b.id))
    .slice(0, 3)
}
