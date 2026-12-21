import { z } from 'zod'
import { profile } from './profile'
import type { Locale } from './i18n'
export const updateContent = profile
  .pick({ story: true, alt: true, caption: true, rights: true, translations: true })
  .extend({ story: z.string().trim().min(1).max(8000) })
export type Content = z.infer<typeof updateContent>
export type Post = {
  id: string
  animal: string
  name: string | null
  personal: boolean
  published: string | null
  content: Content
  image: boolean
}
export function copyFor(content: Content, locale: Locale) {
  const translated = locale !== 'de' && content.translations[locale]
  return translated ? { ...translated, language: locale } : { ...content, language: 'de' }
}
