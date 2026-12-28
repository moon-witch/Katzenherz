import { reviewedTranslations } from '../../ops/checks/translations'
import { publication } from '../../ops/checks/publication'
import { compareArchives } from '../../ops/checks/publication-review'
import { test, expect, afterAll } from 'vitest'
import { drizzle } from 'drizzle-orm/postgres-js'
import { local } from '../../ops/local/config'
import { publishStageTranslations } from '../../src/lib/server/imports/publicTranslations'
import { published } from '../../src/lib/server/content/stories'
import { localStory } from '../../src/lib/editorial/story'
import { diary, query } from '../../src/lib/server/diary'
import regional from '../../ops/regional.json'

if (!/\/kh_test_[a-f0-9]{32}$/.test(local.DATABASE_URL)) throw Error('Use pnpm integration')
const db = drizzle(local.DATABASE_URL)
const sql = db.$client
afterAll(() => sql.end())

test('staging copies follow exact public revisions, search in the selected language and respect editorial copy', async () => {
  const { entry, title, story, alt, location, source } = regional[0]
  const original = {
    title,
    story,
    alt,
    location,
    source,
    caption: location + ' · KatzenHerz',
    byline: 'KatzenHerz',
    translations: {
      en: { title: 'Editorial translation', story: 'Approved text', alt: '', caption: '' },
    },
  }
  const [row] =
    await sql`insert into story_revisions(entry,author,content,approval,review,published)
 select ${entry},"userId",${JSON.stringify(original)}::jsonb,gen_random_uuid(),'{}',clock_timestamp() from staff where active limit 1 returning version`
  try {
    const archive = await publication()
    const reviewed = structuredClone(archive)
    const source = reviewed.records.find((r) => r.id === entry)!
    source.decision = 'approved'
    source.language.de = 'approved'
    for (const photo of source.images) photo.rights = 'approved'
    const allowed = compareArchives(reviewed, archive)
    const plan = await reviewedTranslations(sql, allowed)
    const approval = plan.records.find((x) => x.id === entry)!
    expect(approval.decision).toBe('hold')
    expect(
      await sql`select from publication_translations where revision=${row.version}`,
    ).toHaveLength(0)
    approval.decision = 'approved'
    await expect(
      reviewedTranslations(sql, compareArchives(archive, archive), plan),
    ).rejects.toThrow('stale')
    await expect(
      reviewedTranslations(sql, allowed, { records: [{ ...approval, translations: {} }] }),
    ).rejects.toThrow('Edited')
    for (let i = 0; i < 2; i++)
      expect((await reviewedTranslations(sql, allowed, plan)).applied).toBe(1)
    expect(
      await sql`select from publication_translations where revision=${row.version}`,
    ).toHaveLength(1)
    expect(localStory((await published(sql, entry))!, 'en').story).toBe('Approved text')
    for (let i = 0; i < 2; i++) await publishStageTranslations(sql)
    const item = (await published(sql, entry))!
    expect(localStory(item, 'de').story).toBe(story)
    expect(localStory(item, 'en').story).toBe('Approved text')
    expect(localStory(item, 'de-CH').language).toBe('de-CH')
    const greek = localStory(item, 'el')
    expect(greek.language).toBe('el')
    const list = await diary(
      { db, locale: 'el', fixtures: true } as unknown as App.Locals,
      query(new URLSearchParams({ q: greek.title })),
    )
    expect(list.stories.some((x) => x.id === entry && !x.fallback)).toBe(true)
    await sql`insert into story_revisions(entry,previous,author,content,approval,review,published)
    select entry,version,author,content||'{"story":"Neu"}',gen_random_uuid(),'{}',clock_timestamp() from story_revisions where version=${row.version}`
    await expect(reviewedTranslations(sql, allowed, plan)).rejects.toThrow('stale')
    await publishStageTranslations(sql)
    expect(localStory((await published(sql, entry))!, 'el').language).toBe('de')
  } finally {
    await sql`delete from publication_translations where revision=${row.version}`
    await sql`delete from story_revisions where entry=${entry}`
  }
})
