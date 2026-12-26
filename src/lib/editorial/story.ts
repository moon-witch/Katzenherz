import { z } from 'zod'
import { alternatives } from '../profile'
import type { Locale } from '../i18n'
export function archiveText(locale: Locale) {
  return locale === 'el'
    ? [
        'Αρχείο',
        'Παλαιότερες δράσεις',
        'Ιστορικές αναφορές. Δεν γίνονται δεκτές δωρεές για αυτές τις δράσεις.',
      ]
    : locale === 'en'
      ? [
          'Archive',
          'Past campaigns',
          'Historical reports. These campaigns are closed to donations.',
        ]
      : [
          'Archiv',
          'Frühere Aktionen',
          'Berichte aus dem Archiv. Für diese Aktionen werden keine Spenden mehr gesammelt.',
        ]
}
const short = z.string().trim().min(1).max(160)
const copy = z.object({
  title: short,
  story: z.string().trim().min(1).max(10000),
  alt: z.string().trim().max(300),
  caption: z.string().trim().max(180),
})
export const article = copy.extend({
  byline: short,
  source: z.string().trim().max(160).default(''),
  location: short,
  translations: z.partialRecord(z.enum(alternatives), copy),
})
export type Story = {
  archived?: boolean
  original?: string | null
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
