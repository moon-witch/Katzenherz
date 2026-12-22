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
export const profile = z.object({
  gallery: z
    .array(
      z.object({
        asset: z.uuid(),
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
export function ready(p: Profile) {
  return (
    Object.values(p.translations ?? {}).every((t) => !!(t.story && t.alt)) &&
    !!((p.name || p.colony) && p.story && p.alt && p.rights && (!p.available || p.listed))
  )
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
