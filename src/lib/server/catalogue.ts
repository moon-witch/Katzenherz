import type { Locale } from '../i18n'
import { sql, and, eq, isNotNull } from 'drizzle-orm'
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
export function catalogue({ db, member, locale, fixtures }: App.Locals) {
  const translation = sql`case when ${p.languages}->>${locale}::text='approved' then ${r.content}->'translations'->${locale}::text end`
  return db
    .select({
      id: a.id,
      headline: sql<string | null>`${r.content}->>'headline'`,
      caregiver: sql<string | null>`${r.content}->>'caregiver'`,
      featured: sql<number>`coalesce((${r.content}->>'featured')::int,0)`,
      name: a.name,
      location: l.name,
      sex: a.sex,
      birth: a.birth,
      needs: a.needs,
      available: a.available,
      language: sql<Locale>`case when (${translation}) is null then 'de' else ${locale}::text end`,
      story: sql<string>`coalesce((${translation})->>'story',${p.story})`,
      photo: p.photo,
      alt: sql<string | null>`coalesce((${translation})->>'alt',${p.alt})`,
      caption: sql<string | null>`coalesce((${translation})->>'caption',${r.content}->>'caption')`,
      personality: sql<
        string | null
      >`coalesce((${translation})->>'personality',${r.content}->>'personality')`,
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
        fixtures
          ? undefined
          : sql`not (${p.id} between '00000000-0000-4000-8000-000000000020' and '00000000-0000-4000-8000-000000000025')`,
        eq(a.listed, true),
        eq(a.memorial, false),
        eq(p.current, true),
        isNotNull(p.publishedAt),
      ),
    )
    .orderBy(a.id)
}
export async function save(locals: App.Locals, id: string) {
  if (!locals.member) error(403)
  if (!(await catalogue(locals)).some((cat) => cat.id === id)) error(404)
  await locals.db.insert(f).values({ userId: locals.member, animalId: id }).onConflictDoNothing()
}
export async function toggle({ locals, request }: RequestEvent) {
  const data = await request.formData()
  const id = z.uuid().safeParse(data.get('id'))
  if (!id.success) error(400)
  if (!locals.member) redirect(303, '/' + locals.locale + '/anmelden?save=' + id.data)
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
