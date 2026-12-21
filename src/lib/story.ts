import { z } from 'zod'
import { alternatives } from './profile'
import type { Locale } from './i18n'
const short = z.string().trim().min(1).max(160)
const copy = z.object({
  title: short,
  story: z.string().trim().min(1).max(10000),
  alt: z.string().trim().max(300),
  caption: z.string().trim().max(180),
})
export const article = copy.extend({
  byline: short,
  source: short,
  location: short,
  translations: z.partialRecord(z.enum(alternatives), copy),
})
export type Story = {
  version: string
  entry: string
  published: string | null
  image: boolean
  content: z.infer<typeof article>
}
export function localStory(item: Story, locale: Locale) {
  const translated = locale !== 'de' && item.content.translations[locale]
  return translated ? { ...translated, language: locale } : { ...item.content, language: 'de' }
}
