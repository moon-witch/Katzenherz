import { test, expect } from 'vitest'
import { versions, compare, fieldLanguage } from '../../src/lib/editorial/editorial'
import { planTranslation } from '../../src/lib/editorial/translation'
import { contextOf } from '../../src/lib/kai/chat'
import { article } from '../../src/lib/editorial/story'
import { campaignCopy } from '../../src/lib/donations/fundraiser'

test('original stories and campaigns need no citation and supplied sources stay bounded', () => {
  const base = { title: 'Chania', alt: '', translations: {} }
  for (const [schema, content, limit] of [
    [
      article,
      { ...base, story: 'Unser Bericht', byline: 'Team', location: 'Chania', caption: '' },
      160,
    ],
    [campaignCopy, { ...base, purpose: 'Hilfe' }, 200],
  ] as const) {
    expect(schema.parse(content).source).toBe('')
    expect(schema.parse({ ...content, source: '   ' }).source).toBe('')
    expect(schema.parse({ ...content, source: '  Bericht  ' }).source).toBe('Bericht')
    expect(schema.safeParse({ ...content, source: 'a'.repeat(limit + 1) }).success).toBe(false)
  }
})

test('reviews isolate each language and include removed captions, translated photos and video', () => {
  expect(fieldLanguage('de-CH-story')).toBe('de-CH')
  expect(fieldLanguage('de-videoAlt')).toBe('de')
  const before = versions({
    story: 'Original',
    translations: { el: { story: 'Α', caption: 'Foto' } },
    gallery: [{ alt: 'Bild', translations: { el: 'Bild 2' } }],
  })
  const after = versions({
    story: 'Original',
    translations: { el: { story: 'Β' } },
    videoAlt: { el: 'Video' },
  })
  expect(
    compare(before, after, 'el')
      .filter((r) => r.changed)
      .map((r) => r.key)
      .sort(),
  ).toEqual(['Alternativtext · Foto 2', 'caption', 'story', 'videoAlt'])
  expect(compare(before, after, 'de').find((r) => r.key === 'story')?.changed).toBe(false)
  expect(
    contextOf([
      {
        role: 'assistant',
        step: 'Entwurf',
        text: 'Felder',
        entries: [{ label: 'Ort', value: 'Privat' }],
      },
    ]),
  ).toEqual([])
})
test('manual page translation survives automatic translation of the original', () => {
  const data = new FormData()
  data.set('language', 'de')
  data.set('field0', 'Titel')
  data.set('en-field0', 'Manual')
  const original = new FormData()
  original.set('field0', 'Vorher')
  original.set('en-field0', 'Before')
  const plan = planTranslation('/seiten/verein', data, original)!
  plan.apply({ en: { field0: 'Title' }, 'de-CH': { field0: 'Titel' }, el: { field0: 'Τίτλος' } })
  expect(data.get('en-field0')).toBe('Manual')
  expect(data.get('el-field0')).toBe('Τίτλος')
})
