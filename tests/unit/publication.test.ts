import { compareArchives } from '../../ops/checks/publication-review'
import { sourceKey } from '../../src/lib/server/imports/publicTranslations'
import { test, expect } from 'vitest'
import { publication } from '../../ops/checks/publication'
test('review candidates bind the original archive and leave rights, translations and approvals open', async () => {
  const { records, excluded } = await publication()
  expect(records.filter((r) => r.kind === 'profile')).toHaveLength(143)
  expect(records.filter((r) => r.kind === 'story')).toHaveLength(189)
  expect(records.filter((r) => !r.original)).toHaveLength(188)
  expect(
    records.every(
      (r) =>
        r.decision === 'hold' &&
        r.language.el === 'fallback' &&
        r.images.every((i) => i.rights === 'pending' && /^[a-f0-9]{64}$/.test(i.sha256)),
    ),
  ).toBe(true)
  expect(records.flatMap((r) => r.images)).toHaveLength(512)
  expect(excluded).toHaveLength(6)
})

test('only unchanged and cleared archive entries survive review', async () => {
  const current = await publication()
  const previous = structuredClone(current)
  const [kept, text, image, denied] = previous.records
  for (const row of [kept, text, image, denied]) {
    row.decision = 'approved'
    row.language.de = 'approved'
    for (const photo of row.images) photo.rights = 'approved'
  }
  text.sha256 = '0'.repeat(64)
  image.images[0].sha256 = '1'.repeat(64)
  denied.images[0].rights = 'denied'
  const fixture = crypto.randomUUID()
  previous.records.pop()
  previous.records.push({ ...kept, id: fixture })
  const diff = compareArchives(previous, current)
  expect(diff.eligible).toEqual([kept.id])
  expect(diff.removed).toEqual([fixture])
  expect(diff.records.at(-1)?.change).toBe('added')
  expect(diff.records.filter((x) => x.change === 'changed').map((x) => x.id)).toEqual([
    text.id,
    image.id,
  ])
  expect(diff.records[3].missingRights).toBe(1)
  expect(diff.records[0].languageGaps).toHaveLength(3)
  expect(diff.records.filter((x) => x.missingDate)).toHaveLength(188)
  expect(() => compareArchives({ ...previous, records: [kept, kept] }, current)).toThrow(
    'Duplicate',
  )
  const profile = {
    kind: 'profile' as const,
    id: kept.id,
    content: { gallery: [{ alt: 'A' }, { alt: 'B' }] },
  }
  const key = sourceKey(profile)
  profile.content.gallery.reverse()
  expect(sourceKey(profile)).not.toBe(key)
})
