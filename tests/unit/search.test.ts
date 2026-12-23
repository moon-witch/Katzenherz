import { test, expect } from 'vitest'
import { indexPolicy, excerpt, jsonLd } from '../../src/lib/search'
test('canonical pages keep pagination and drop tracking, filters never become canonical pages', () => {
  const policy = (query: string) => indexPolicy('/katzen', new URLSearchParams(query))
  expect(policy('page=3&ref=test')).toMatchObject({ index: true, suffix: '?page=3' })
  expect(policy('page=1&catalogue=1').suffix).toBe('')
  expect(policy('location=Peristeri&page=3').index).toBe(false)
  for (const path of [
    '/admin',
    '/mein-bereich',
    '/einladung/secret',
    '/schenken',
    '/patenschaft/1',
    '/anmelden',
    '/beitrag/1',
  ])
    expect(indexPolicy(path, new URLSearchParams()).index).toBe(false)
})
test('metadata stays plain text, bounded and safe inside a script', () => {
  const source = '</script><script>alert("cat")</script>'
  expect(jsonLd(source)).not.toContain('<')
  expect(JSON.parse(jsonLd(source))).toBe(source)
  expect(excerpt('  Katze\n   in Chania  ')).toBe('Katze in Chania')
  expect(Array.from(excerpt('🐈'.repeat(200)))).toHaveLength(160)
})
