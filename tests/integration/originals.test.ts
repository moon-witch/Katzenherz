import { previousDestination } from '../../src/lib/server/publicLinks'
import { expect, test } from 'vitest'
import postgres from 'postgres'
import { local } from '../../ops/local/config'
import { publication } from '../../ops/checks/publication'
import { originals, decisions, importItem, importPage } from '../../ops/checks/originals'
import { translationCandidates } from '../../src/lib/server/imports/publicTranslations'
import { storage } from '../../src/lib/server/media/storage'

test('reviewed originals replay without duplicating media, pages or revisions', async () => {
  if (!/\/kh_test_[a-f0-9]{32}$/.test(local.DATABASE_URL)) throw Error('Use pnpm integration')
  const db = postgres(local.DATABASE_URL),
    media = storage(local)
  const cleanup: string[] = [],
    published: string[] = []
  try {
    const archive = await publication()
    const cat = archive.records.find((r) => r.kind === 'profile' && r.images.length > 1)!
    const story = archive.records.find((r) => r.kind === 'story' && r.images.length && !r.original)!
    const review = decisions()
    review.editor = (await db`select "userId" id from staff where active limit 1`)[0].id
    review.pages[0].decision = 'approved'
    for (const r of [cat, story]) {
      r.decision = 'approved'
      r.language.de = 'approved'
      for (const img of r.images) img.rights = 'approved'
    }
    await expect(originals(archive, review)).rejects.toThrow('date')
    review.undated = { [story.id]: '2025-11-17' }
    const plan = await originals(archive, review)
    expect(plan.items.length).toBe(2)
    expect(plan.excluded).toBe(330)
    expect(plan.redirects[new URL(cat.source).pathname]).toBe('/de/katzen/' + cat.id)
    expect(Object.keys(plan.redirects).some((k) => k.includes('#'))).toBe(false)
    cat.images[0].sha256 = '0'.repeat(64)
    expect((await originals(archive, review)).items.length).toBe(1)
    const rollback = Error('rollback')
    await db
      .begin(async (tx) => {
        await tx`set local kh.publication='production'`
        const run = async () => {
          const ids = []
          for (const item of plan.items)
            ids.push(
              await importItem(
                tx,
                {
                  ...media,
                  async prepare(file) {
                    const asset = await media.prepare(file)
                    cleanup.push(asset.id)
                    return asset
                  },
                  async release(id, key) {
                    published.push(key)
                    await media.release(id, key)
                  },
                },
                plan.editor,
                item,
              ),
            )
          ids.push(await importPage(tx, plan.editor, plan.approvedPages[0]))
          return ids
        }
        const ids = await run()
        expect(await run()).toEqual(ids)
        expect(cleanup.length).toBe(cat.images.length + 1)
        const candidates = (await translationCandidates(tx)).filter((c) => ids.includes(c.revision))
        expect(candidates.map((c) => !!c.translations)).toEqual([true, true, true])
        expect(
          (await tx`select original::text from story_origin where entry=${story.id}`)[0].original,
        ).toBe('2025-11-17')
        expect(
          (
            await tx`select ("publishedAt" at time zone 'Europe/Zurich')::date::text as day from profiles where id=${ids[0]}`
          )[0].day,
        ).toBe(cat.original)
        const oldPath = new URL(cat.source).pathname
        expect(await previousDestination(tx, oldPath)).toBe('/de/katzen/' + cat.id)
        await tx`delete from publication_manifest where entity=${cat.id}`
        expect(await previousDestination(tx, oldPath)).toBeUndefined()
        throw rollback
      })
      .catch((e) => {
        if (e !== rollback) throw e
      })
  } finally {
    await db.end()
    for (const id of cleanup) await media.erasePhoto('asset:' + id)
    for (const id of published) await media.erasePhoto('public:' + id)
  }
}, 30000)
