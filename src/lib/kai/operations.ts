import { z } from 'zod'
export const searchInput = z.strictObject({
  region: z.enum(['crete', 'athens']),
  below: z.int().min(1).max(1000),
  offset: z.int().min(0).max(100000),
})
export const catSummary = z.strictObject({
  id: z.uuid(),
  name: z.string().max(200),
  location: z.string().max(200),
  active: z.int().nonnegative(),
})
export const searchResult = z.strictObject({ cats: z.array(catSummary).max(25), more: z.boolean() })
export function operationPath(input: string) {
  const place = input.match(/\b(Kreta|Athen)\b/i)
  const threshold = input.match(/weniger als (ein(?:en)?|zwei|drei|vier|fünf|\d+) Pat(?:en|innen)/i)
  if (!place || !threshold) return
  const n = threshold[1].toLowerCase()
  const below =
    Number(n) || ['', 'einen', 'zwei', 'drei', 'vier', 'fünf'].indexOf(n === 'ein' ? 'einen' : n)
  if (below < 1 || below > 1000) return
  return (
    '/katzen/paten?kai=1&region=' +
    (place[1].toLowerCase() === 'kreta' ? 'crete' : 'athens') +
    '&below=' +
    below
  )
}
