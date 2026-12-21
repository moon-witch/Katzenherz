import { z } from 'zod'
export const profile = z.object({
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
  return !!((p.name || p.colony) && p.story && p.alt && p.rights && (!p.available || p.listed))
}
export const languageDecision = z.object({
  de: z.literal('approved'),
  'de-CH': z.literal('fallback'),
  en: z.literal('fallback'),
  el: z.literal('fallback'),
})
export function mediaURL(id: string, preview = false, width = 1200) {
  return '/api/media/' + id + '?w=' + width + (preview ? '&preview=1' : '')
}
