import { test, expect } from 'vitest'
import { decision, localCopy, blank, ready, translationsFrom } from '../../src/lib/profile'
test('V5 translations need both story and alt text, fallback stays labelled', () => {
  const data = new FormData()
  data.set('en-story', 'A story')
  const source = { ...blank, name: 'Elio', rights: true, story: 'Geschichte', alt: 'Foto' }
  expect(ready({ ...source, translations: translationsFrom(data) })).toBe(false)
  data.set('en-alt', 'Photo')
  const p = { ...source, translations: translationsFrom(data) }
  expect(ready(p)).toBe(true)
  expect(decision(p, 'en')).toBe('approved')
  expect(decision(p, 'el')).toBe('fallback')
  expect(localCopy(p, 'en')).toMatchObject({ language: 'en', story: 'A story', alt: 'Photo' })
  expect(localCopy(p, 'el')).toMatchObject({ language: 'de', story: 'Geschichte', alt: 'Foto' })
})
