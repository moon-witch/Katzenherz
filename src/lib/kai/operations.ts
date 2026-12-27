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
  if (
    /^(?:was steht an|welche aufgaben (?:sind offen|stehen an)|offene aufgaben|aufgabenübersicht)[?.!]?$/iu.test(
      input,
    )
  )
    return '/werkstatt/auskunft'
  const year = input.match(
    /^(?:(?:bereite|prüfe|zeige) (?:(?:den|die) )?)?(?:spendenbescheinigungen|jahresabschluss)(?: (?:für )?(19\d\d|20\d\d))?(?: vor)?[.!?]?$/iu,
  )
  if (year) return '/beitraege/jahresabschluss' + (year[1] ? '?year=' + year[1] : '')
  const supporters = input.match(
    /^(?:wie viele (?:aktive )?(?:paten|patinnen|patenschaften) hat |(?:zeige? (?:mir )?(?:die )?)?patenschaften (?:von|für) )([\p{L}\p{M}\p{N} ’'\-]{1,80})[.!?]?$/iu,
  )
  if (supporters) return '/katzen/paten/details?' + new URLSearchParams({ name: supporters[1] })
  const draft = input.match(
    /^bereite (?:für )?(?:alle )?bisherigen Pat(?:en|innen) von (.{1,80}?) eine persönliche Nachricht vor[.!?]?$/iu,
  )
  if (draft) return '/katzen/paten/nachricht?' + new URLSearchParams({ kai: '1', name: draft[1] })
  const place = input.match(/\b(Kreta|Athen)\b/i)
  const threshold = input.match(/weniger als (ein(?:en)?|zwei|drei|vier|fünf|\d+) Pat(?:en|innen)/i)
  const without =
    /^(?:welche katzen |(?:zeig(?:e)?|liste) (?:mir )?(?:alle )?katzen )(?:auf kreta|in athen) (?:haben (?:noch )?keine|ohne) (?:aktiven? )?(?:paten|patinnen|patenschaften)[?.!]?$/iu.test(
      input,
    )
  if (!place || (!threshold && !without)) return
  const n = threshold?.[1].toLowerCase() ?? '1'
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

export const previewInput = z.strictObject({ animal: z.uuid() })
export const previewResult = catSummary.extend({
  past: z.int().nonnegative(),
  draft: z.string().max(1200),
})
