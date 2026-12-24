import { expect, test } from 'vitest'
import { translate, translationRequest } from '../../src/lib/server/kai/translation'
import { planTranslation } from '../../src/lib/editorial/translation'
import { alternatives } from '../../src/lib/profile'

const request = { scope: 'profile' as const, version: '', source: { story: 'Luna spielt.' } }
const copies = {
  'de-CH': { story: 'Luna spielt.' },
  en: { story: 'Luna is playing.' },
  el: { story: 'Η Λούνα παίζει.' },
}
function draft(fields: Record<string, string>) {
  const data = new FormData()
  for (const [key, value] of Object.entries(fields)) data.set(key, value)
  return data
}
test('Only editorial fields are sent, with no identities, private tasks, credentials or payment instructions', () => {
  for (const path of ['/posteingang/1', '/beitraege', '/gedenken/1', '/entwuerfe/1']) {
    const data = draft({ recipient: crypto.randomUUID(), story: 'private', 'en-story': '' })
    expect(planTranslation(path, data, data)).toBeUndefined()
  }
  for (const source of [
    { name: 'Luna' },
    { email: 'test' },
    { story: 'test@example.test' },
    { story: 'https://example.test' },
    { story: '<script>' },
    { target: '100' },
  ])
    expect(translationRequest.safeParse({ ...request, source }).success).toBe(false)
})
test('An edit regenerates changed fields and preserves manual work and unrelated translations', () => {
  const original = {
    story: 'Alt',
    alt: 'Foto',
    'en-story': 'Old',
    'el-story': 'old',
    'de-CH-story': 'alt',
    'en-alt': 'Photo',
  }
  const data = draft({
    ...original,
    story: 'Luna spielt.',
    'el-story': 'Eigene Übersetzung',
    source: 'Private provenance',
  })
  const plan = planTranslation('/inhalte/1', data, draft(original))!
  expect(plan.input.source).toEqual(request.source)
  plan.apply(copies)
  expect(data.get('el-story')).toBe('Eigene Übersetzung')
  expect(data.get('en-story')).toBe(copies.en.story)
  expect(data.get('en-alt')).toBe('Photo')
  expect(planTranslation('/inhalte/1', data, data)).toBeUndefined()
})
test('Manual fallback removes stale translations. Private updates cannot be switched into automatic translation.', () => {
  const original = draft({
    story: 'A',
    'en-story': 'Old',
    'en-alt': 'Old caption',
    recipient: 'private',
  })
  const body = draft({
    story: 'B',
    'en-story': 'Old',
    'en-alt': 'Old caption',
    recipient: 'shared',
  })
  expect(planTranslation('/entwuerfe/1', body, original)).toBeUndefined()
  planTranslation('/katzen/1', body, original)!.apply()
  expect(body.get('en-story')).toBe('')
  expect(body.get('en-alt')).toBe('')
  const manual = draft({ story: 'B', 'en-story': 'Old', 'en-alt': 'Edited by hand' })
  planTranslation('/katzen/1', manual, original)!.apply()
  expect(manual.get('en-alt')).toBe('Edited by hand')
})
test('All localised versions are required, validated and metered together', async () => {
  const usage = { input: null, output: null }
  const run = (args: unknown) =>
    translate(request, 'synthetic', 'test', usage, async (_, init) => {
      const body = JSON.parse(String(init?.body))
      expect(body.store).toBe(false)
      expect(JSON.parse(body.input).source).toEqual(request.source)
      expect(body.tools[0].parameters.required).toEqual(alternatives)
      return Response.json({
        status: 'completed',
        output: [
          { name: 'draft_translation', type: 'function_call', arguments: JSON.stringify(args) },
        ],
        usage: { input_tokens: 70, output_tokens: 100 },
      })
    })
  expect(await run(copies)).toEqual(copies)
  expect(usage).toEqual({ input: 70, output: 100 })
  for (const bad of [
    { en: copies.en },
    { ...copies, el: { story: '' } },
    { ...copies, en: { story: '<script>' } },
    { ...copies, publish: true },
  ])
    await expect(run(bad)).rejects.toThrow()
})
