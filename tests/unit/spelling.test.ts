import { expect, test } from 'vitest'
import { proofRequest, validateEdits } from '../../src/lib/server/kai/spelling'
test('proofreading uses a unique literal context and rejects guessed edits', () => {
  const text = 'Das ist gut. Das ist gut für die Katzze.'
  const fix = { original: 'Katzze', replacement: 'Katze', context: 'für die Katzze.' }
  expect(
    validateEdits(text, {
      fixes: [
        fix,
        fix,
        { ...fix, original: 'Das', context: 'Das ist gut' },
        { ...fix, context: 'falsch' },
        { ...fix, replacement: 'Katze 50' },
      ],
    }),
  ).toEqual([{ word: 'Katzze', index: text.indexOf('Katzze'), replacement: 'Katze' }])
  expect(proofRequest.safeParse({ text: 'a@example.org', lang: 'de' }).success).toBe(false)
})
