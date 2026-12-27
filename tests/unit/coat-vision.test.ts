import { expect, test } from 'vitest'
import { z } from 'zod'
import { coats } from '../../src/lib/coat'
import { catalogueCoats } from '../../src/lib/server/animals/catalogueCoats'
import {
  coatEnabled,
  coatModel,
  coatPolicy,
  reviewedSuggestion,
  suggestCoat,
} from '../../src/lib/server/kai/coatVision'
import benchmark from './coat-predictions.json'

test('the approved policy clears 90% precision across the complete reviewed set', () => {
  expect(benchmark.coatPolicy).toBe(coatPolicy)
  expect(Object.keys(benchmark.raw).sort()).toEqual(Object.keys(catalogueCoats).sort())
  expect(Object.keys(benchmark.raw)).toHaveLength(140)
  const results = Object.entries(benchmark.raw).map(([id, raw]) => ({
    expected: catalogueCoats[id],
    actual: reviewedSuggestion(z.enum([...coats, 'uncertain']).parse(raw)),
  }))
  const suggestions = results.filter((r) => r.actual !== 'uncertain')
  const correct = suggestions.filter((r) => r.expected === r.actual)
  expect(suggestions).toHaveLength(115)
  expect(correct).toHaveLength(107)
  expect(correct.length / suggestions.length).toBeGreaterThanOrEqual(0.9)
  expect(coatEnabled({})).toBe(false)
  expect(coatEnabled({ OPENAI_API_KEY: 'synthetic', KH_KAI_COAT: 'off' })).toBe(false)
  expect(coatEnabled({ OPENAI_API_KEY: 'synthetic' })).toBe(true)
})

function reply(result: unknown, model = coatModel) {
  return Response.json({
    object: 'response',
    model,
    status: 'completed',
    output: [
      {
        type: 'message',
        role: 'assistant',
        content: [{ type: 'output_text', text: JSON.stringify(result) }],
      },
    ],
    usage: { input_tokens: 300, output_tokens: 8 },
  })
}
const images = [new Uint8Array([0, 1]), new Uint8Array([2, 3])]
test('Kai receives only the photo variants, no profile text, URLs or metadata', async () => {
  const usage = { input: null, output: null }
  const answer = await suggestCoat(images, 'synthetic', usage, async (_, init) => {
    const body = JSON.parse(String(init?.body))
    expect(body.store).toBe(false)
    expect(body.input).toEqual([
      {
        role: 'user',
        content: images.map((photo) => ({
          type: 'input_image',
          detail: 'high',
          image_url: 'data:image/webp;base64,' + Buffer.from(photo).toString('base64'),
        })),
      },
    ])
    return reply({ evidence: 'clear', coat: 'ginger' })
  })
  expect(answer).toBe('ginger')
  expect(usage).toEqual({ input: 300, output: 8 })
})

test('Kai abstains on ambiguous subjects and rejects invalid model output', async () => {
  const usage = { input: null, output: null }
  for (const evidence of ['ambiguous', 'multiple_subjects', 'poor_view']) {
    expect(
      await suggestCoat(images, 'synthetic', usage, async () => reply({ evidence, coat: 'black' })),
    ).toBe('uncertain')
  }
  expect(reviewedSuggestion('mixed')).toBe('uncertain')
  for (const result of [
    { coat: 'tabby' },
    { coat: 'purple', evidence: 'clear' },
    { coat: 'grey', evidence: 'clear', title: 'unexpected' },
  ]) {
    await expect(
      suggestCoat(images, 'synthetic', usage, async () => reply(result)),
    ).rejects.toThrow()
  }
  await expect(
    suggestCoat(images, 'synthetic', usage, async () =>
      reply({ evidence: 'clear', coat: 'black' }, 'other'),
    ),
  ).rejects.toThrow()
  await expect(suggestCoat([], 'synthetic', usage)).rejects.toThrow()
})
