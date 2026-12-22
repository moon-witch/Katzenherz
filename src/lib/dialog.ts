import { z } from 'zod'
import { sections } from './association'
import { locales } from './i18n'

// Only proposed public text and public subject names. No route, HTML, receipt,
// recipient, permission, review, payment, identifier or executable action fields.
export const kinds = ['newCat', 'profile', 'story', 'campaign', 'page', 'clarify'] as const
export const keys = [
  'name',
  'location',
  'headline',
  'personality',
  'story',
  'caption',
  'title',
  'purpose',
  'field0',
  'field1',
  'field2',
  'field3',
] as const
export type PublicKind = (typeof kinds)[number]
export const allowed: Record<PublicKind, readonly string[]> = {
  newCat: ['name', 'location', 'headline', 'personality', 'story', 'caption'],
  profile: ['headline', 'personality', 'story', 'caption'],
  story: ['title', 'story', 'location', 'caption'],
  campaign: ['title', 'purpose'],
  page: ['field0', 'field1', 'field2', 'field3'],
  clarify: [],
}
export const suggestion = z
  .strictObject({
    intent: z.enum(kinds),
    subject: z.string().max(100),
    section: z.enum([...sections, '']),
    question: z.string().max(350),
    edits: z
      .array(z.strictObject({ field: z.enum(keys), value: z.string().trim().min(1).max(2000) }))
      .max(8),
  })
  .refine(
    (r) =>
      r.edits.every((e) => allowed[r.intent].includes(e.field)) &&
      new Set(r.edits.map((e) => e.field)).size === r.edits.length,
  )
export type Suggestion = z.infer<typeof suggestion>
export function sensitive(text: string) {
  return /@|https?:|www\.|sk-|bearer\s|\d[\d ()./-]{5,}\d|[a-z]{2}\d{2}\s?\d|[\w-]{32,}|privat|zahlung|rechnung|konto|transaktion|iban|paypal|twint|geheim|passwort|passkey|telefon|anmelde|otp\b|empfänger|antwort|posteingang|frage von|patin|spender|adresse|e-mail|patient|verstorben|abbuch|kündig|todesfall|vertrag|gutschein|password|payment|recipient|private|billing|donor|bankdaten|nachricht/i.test(
    text,
  )
}
export const turn = z
  .strictObject({
    instruction: z.string().trim().min(3).max(1200),
    consent: z.literal(true),
    scope: z.enum(kinds),
    language: z.enum(locales),
    // Previous proposals are manually selected by the editor. No transcript.
    previous: z.string().max(2000).default(''),
  })
  .refine((t) => !sensitive(t.instruction + ' ' + t.previous))
export type Turn = z.infer<typeof turn>
export async function askOpenAI(input: Turn, signal: AbortSignal) {
  if (!navigator.onLine || !turn.safeParse(input).success)
    throw Error('Bitte nur öffentliche Angaben ohne persönliche Daten eingeben.')
  const r = await fetch('/api/admin/dialog', {
    method: 'POST',
    signal,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(input),
  })
  if (!r.ok)
    throw Error(
      r.status === 429
        ? 'Zu viele Anfragen. Bitte in zehn Minuten erneut versuchen.'
        : 'Kein Vorschlag verfügbar. Du kannst im Chat selbst weiterschreiben.',
    )
  return suggestion.parse(await r.json())
}
