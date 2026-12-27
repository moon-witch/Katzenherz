import { coats } from './coat'
import { z } from 'zod'
import type { Locale } from './i18n'
export const alternatives = ['de-CH', 'en', 'el'] as const
const translation = z.object({
  headline: z.string().trim().max(55).optional(),
  transcript: z.string().trim().max(8000).optional(),
  personality: z.string().trim().max(200),
  story: z.string().trim().max(8000),
  alt: z.string().trim().max(300),
  caption: z.string().trim().max(180),
})
export type Translation = z.infer<typeof translation>
export function translationsFrom(data: FormData) {
  const translations: Partial<Record<(typeof alternatives)[number], Translation>> = {}
  for (const locale of alternatives) {
    const text = (key: string) => String(data.get(locale + '-' + key) ?? '').trim()
    const value = {
      ...(text('headline') ? { headline: text('headline') } : {}),
      ...(text('transcript') ? { transcript: text('transcript') } : {}),
      story: text('story'),
      alt: text('alt'),
      caption: text('caption'),
      personality: text('personality'),
    }
    if (Object.values(value).some(Boolean)) translations[locale] = value
  }
  return translations
}
export const extraPhotos = [0, 1, 2, 3] as const
export const photoSlots = [0, ...extraPhotos.map((i) => i + 1)]
export function parsePhotoOrder(value: FormDataEntryValue | null) {
  if (value === null) return photoSlots
  if (typeof value !== 'string') return null
  const ids = value.split(',')
  if (ids.slice().sort().join(',') !== photoSlots.join(',')) return null
  return ids.map(Number)
}
export const placeholderIcon = '/icons/app-512.png'
export const profile = z.object({
  coat: z.enum(coats).optional(),
  detectedCoat: z.enum(coats).optional(),
  placeholder: z.boolean().optional(),
  gallery: z
    .array(
      z.object({
        asset: z.uuid(),
        detectedCoat: z.enum(coats).optional(),
        translations: z
          .partialRecord(z.enum(alternatives), z.string().trim().min(1).max(300))
          .optional(),
        alt: z.string().trim().min(1).max(300),
      }),
    )
    .max(extraPhotos.length)
    .optional(),
  headline: z.string().trim().max(55).optional(),
  caregiver: z.string().trim().max(60).optional(),
  featured: z.coerce.number().int().min(0).max(99).default(0),
  translations: z.partialRecord(z.enum(alternatives), translation).default({}),
  name: z.string().trim().max(80),
  location: z.string().trim().min(1).max(100),
  sex: z.enum(['w', 'm', 'unknown']),
  birth: z.union([z.literal(''), z.iso.date()]),
  care: z.boolean(),
  colony: z.boolean(),
  personality: z.string().trim().max(200),
  story: z.string().trim().max(8000),
  alt: z.string().trim().max(300),
  caption: z.string().trim().max(180),
  rights: z.boolean(),
  listed: z.boolean(),
  available: z.boolean(),
})
export type Profile = z.infer<typeof profile>
export const blank: Profile = {
  featured: 0,
  translations: {},
  name: '',
  location: '',
  sex: 'unknown',
  birth: '',
  care: false,
  colony: false,
  personality: '',
  story: '',
  alt: '',
  caption: '',
  rights: false,
  listed: true,
  available: false,
}
export function sponsorshipAvailable(listed: boolean, requested: boolean) {
  return listed && requested
}
export function ready(p: Profile) {
  return profileIssues(p).length === 0
}
export function profileIssues(p: Profile) {
  const issues: string[] = []
  if (!p.name && !p.colony) issues.push('Gib einen Namen an oder wähle „Mitfutter-Katze“.')
  if (!p.location) issues.push('Wähle einen Standort.')
  if (!p.story) issues.push('Ergänze die Geschichte auf Deutsch.')
  if (!p.placeholder && !p.alt) issues.push('Ergänze den Alternativtext zum Titelbild.')
  if ((!p.placeholder || p.gallery?.length) && !p.rights)
    issues.push('Bestätige die Nutzungsrechte für die Fotos.')
  if (p.available !== sponsorshipAvailable(p.listed, p.available))
    issues.push('Blende das Profil ein oder deaktiviere „Patenschaft möglich“.')
  const names = { 'de-CH': 'Deutsch (Schweiz)', en: 'Englisch', el: 'Griechisch' }
  for (const lang of alternatives) {
    const t = p.translations[lang]
    if (!t) continue
    if (!t.story) issues.push(names[lang] + ' · Ergänze die Geschichte.')
    if (!p.placeholder && !t.alt)
      issues.push(names[lang] + ' · Ergänze den Alternativtext zum Titelbild.')
  }
  return issues
}
export const languageDecision = z.object({
  de: z.literal('approved'),
  'de-CH': z.enum(['fallback', 'approved']),
  en: z.enum(['fallback', 'approved']),
  el: z.enum(['fallback', 'approved']),
})
export function mediaURL(id: string, preview = false, width = 1200) {
  return '/api/media/' + id + '?w=' + width + (preview ? '&preview=1' : '')
}

export function decision(p: Profile, locale: Locale) {
  return locale === 'de' || p.translations?.[locale] ? 'approved' : 'fallback'
}
export function localCopy(p: Profile, locale: Locale) {
  const translated = locale !== 'de' && p.translations?.[locale]
  return translated ? { ...p, ...translated, language: locale } : { ...p, language: 'de' as const }
}
