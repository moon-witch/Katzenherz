import { z } from 'zod'
import { sections } from '../association'
import { locales } from '../i18n'

// Only proposed public text and public subject names. No route, HTML, receipt,
// recipient, permission, review, payment, identifier or executable action fields.
export const unavailable =
  'Diese Funktion ist leider noch nicht verfügbar. Bitte frag Joshua, ob er sie für dich ergänzen kann.'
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
  campaign: ['title', 'purpose', 'story'],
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
      .array(z.strictObject({ field: z.enum(keys), value: z.string().trim().min(1).max(10000) }))
      .max(8),
  })
  .refine(
    (r) =>
      r.edits.every(
        (e) =>
          allowed[r.intent].includes(e.field) &&
          (e.value.length <= 2000 ||
            (e.field === 'story' && (r.intent === 'story' || e.value.length <= 8000)) ||
            (e.field === 'purpose' && e.value.length <= 4000)),
      ) && new Set(r.edits.map((e) => e.field)).size === r.edits.length,
  )
export type Suggestion = z.infer<typeof suggestion>
export function sensitive(text: string) {
  return /@|https?:|www\.|sk-|bearer\s|\d[\d ()./-]{5,}\d|[a-z]{2}\d{2}\s?\d|[\w-]{32,}|privat|zahlung|rechnung|konto|transaktion|iban|paypal|twint|geheim|passwort|passkey|telefon|anmelde|otp\b|empfänger|antwort|posteingang|frage von|patin|spender|adresse|e-mail|patient|verstorben|abbuch|kündig|todesfall|vertrag|gutschein|password|payment|recipient|private|billing|donor|bankdaten|nachricht/i.test(
    text,
  )
}
// Only the selected cat's public copy. Never serialize the entire editorial form.
export const profileContext = z
  .strictObject({
    name: z.string().max(80),
    location: z.string().max(100),
    sex: z.enum(['w', 'm', 'unknown']),
    headline: z.string().max(55),
    personality: z.string().max(200),
    story: z.string().max(8000),
    caption: z.string().max(180),
  })
  .refine((p) => !Object.values(p).some(sensitive))

export function requestsAddition(text: string) {
  return /(?:\b(?:f(?:ü|ue)ge?)\b.*\b(?:hinzu|an|ein)\b|\b(?:erg(?:ä|ae)nze?n?|hinzuf(?:ü|ue)gen|anhängen|append|add)\b)/i.test(
    text,
  )
}

const line = z.strictObject({
  role: z.enum(['user', 'assistant']),
  text: z.string().min(1).max(18000),
})
export type Line = z.infer<typeof line>
export const turn = z
  .strictObject({
    instruction: z.string().trim().min(1).max(2400),
    consent: z.literal(true),
    scope: z.enum(kinds),
    language: z.enum(locales),
    history: z.array(line).max(120).default([]),
    focus: z.enum([...keys, '']).default(''),
    previous: z.string().max(8000).default(''),
    profile: profileContext.optional(),
  })
  .refine(
    (t) =>
      (t.scope === 'profile') === !!t.profile &&
      (t.scope === 'profile'
        ? !t.previous
        : t.previous.length <= 2000 ||
          ((t.scope === 'newCat' || t.scope === 'campaign') && t.focus === 'story')) &&
      (!t.focus || allowed[t.scope].includes(t.focus)) &&
      t.history.reduce((sum, l) => sum + l.text.length, 0) <= 32000 &&
      !t.history.some((l) => sensitive(l.text)) &&
      !sensitive(t.instruction + ' ' + t.previous),
  )
export type Turn = z.infer<typeof turn>
export async function askOpenAI(input: Turn, signal: AbortSignal) {
  if (!navigator.onLine)
    throw Error('Keine Verbindung. Versuche es erneut oder übernimm den Text direkt.')
  if (
    input.history.length > 120 ||
    input.history.reduce((sum, l) => sum + l.text.length, 0) > 32000
  )
    throw Error(
      'Dieses Gespräch ist zu lang. Sichere deinen Entwurf und beginne ein neues Gespräch.',
    )
  if (!turn.safeParse(input).success)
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
  const answer = suggestion.parse(await r.json())
  const normalize = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')
  if (
    !answer.edits.length &&
    answer.intent === 'clarify' &&
    (!answer.question.trim() || normalize(answer.question) === normalize(input.instruction))
  )
    answer.question = unavailable
  return answer
}
