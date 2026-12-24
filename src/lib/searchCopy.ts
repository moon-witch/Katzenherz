import { z } from 'zod'
import { locales } from './i18n'
import { sensitive } from './kai/dialog'

const safe = z
  .string()
  .trim()
  .min(1)
  .refine((v) => !sensitive(v) && !/[<>]/.test(v))
export const leadInput = z.strictObject({
  scope: z.enum(['profile', 'newCat', 'page', 'story', 'campaign']),
  language: z.enum(locales),
  heading: safe.max(200),
  opening: safe.max(650),
  consent: z.literal(true),
})
export const leadResult = z.strictObject({ opening: safe.max(180).refine((v) => !/\n/.test(v)) })
export type LeadInput = z.infer<typeof leadInput>
export function splitLead(text: string, language: string) {
  const first = new Intl.Segmenter(language, { granularity: 'sentence' })
    .segment(text)
    [Symbol.iterator]()
    .next().value
  const opening = first?.segment.trimEnd() ?? ''
  return { opening, rest: text.slice(opening.length) }
}
export function preserveFigures(original: string, proposal: string) {
  const numbers = (s: string) => s.match(/\d+(?:[.,]\d+)*/g)?.sort() ?? []
  return JSON.stringify(numbers(original)) === JSON.stringify(numbers(proposal))
}
