import type { Locale } from './i18n'
import { searchValues } from './navigation/browse'

export const publicPaths = [
  '',
  '/katzen',
  '/aktuelles',
  '/helfen',
  '/verein',
  '/arbeit/chania',
  '/arbeit/peristeri',
  '/kontakt',
  '/spenden',
  '/installieren',
] as const
export function publicPath(path: string) {
  return (
    publicPaths.some((p) => p === path) ||
    /^\/(?:katzen|aktuelles|aktionen|erinnerung)\/[^/]+$/.test(path)
  )
}
export function indexPolicy(path: string, query: URLSearchParams) {
  const list = path === '/katzen' || path === '/aktuelles'
  const filtered =
    (path === '/katzen' && Object.keys(searchValues(query)).some((k) => k !== 'page')) ||
    (path === '/aktuelles' && (query.has('q') || query.has('filter')))
  const preview = ['homePreview', 'preview', 'vorschau', 'assistant', 'token'].some((k) =>
    query.has(k),
  )
  const number = list && !filtered ? Number(searchValues(query).page || 1) : 1
  return {
    index: publicPath(path) && !preview && !filtered,
    preview,
    number,
    suffix: number > 1 ? '?page=' + number : '',
  }
}
export const searchCopy = {
  de: {
    home: 'Katzenpatenschaften in Griechenland',
    cats: 'Lerne die Katzen in Griechenland kennen. Suche nach Namen, Ort oder Pflegebedarf und finde heraus, für welche Katze du eine Patenschaft übernehmen kannst.',
    giving:
      'Mit einer Spende an KatzenHerz hilfst du bei der Versorgung von Katzen in Griechenland. Wähle den Verein oder eine offene Spendenaktion.',
    page: 'Seite',
    memory: 'In Erinnerung an',
  },
  en: {
    home: 'Sponsor a cat in Greece',
    cats: 'Meet the cats in Greece. Search by name, location or care needs and find out which cats you can sponsor.',
    giving:
      'Help KatzenHerz care for cats in Greece. Make a one-off donation to the association or choose an open campaign.',
    page: 'Page',
    memory: 'In memory of',
  },
  el: {
    home: 'Αναδοχή γάτας στην Ελλάδα',
    cats: 'Γνώρισε τις γάτες στην Ελλάδα. Αναζήτησε με βάση το όνομα, την περιοχή ή τις ανάγκες φροντίδας και δες ποιες γάτες μπορείς να στηρίξεις με αναδοχή.',
    giving:
      'Στήριξε τη φροντίδα των γατών στην Ελλάδα με μια εφάπαξ δωρεά στο KatzenHerz ή σε μια ενεργή δράση.',
    page: 'Σελίδα',
    memory: 'Στη μνήμη',
  },
}
export const labels = (locale: Locale) => searchCopy[locale === 'de-CH' ? 'de' : locale]
export function excerpt(value: string, max = 160) {
  const clean = value.replace(/\s+/gu, ' ').trim()
  const chars = Array.from(clean)
  if (chars.length <= max) return clean
  const first = chars.slice(0, max - 1).join('')
  const sentence = first.match(/^(.{65,}[.!?…])\s/u)?.[1]
  return sentence ?? first.replace(/\s+\S*$/u, '').trimEnd() + '…'
}
export function snippet(title: string, body: string) {
  return { title: excerpt(title, 68) + ' · KatzenHerz', description: excerpt(body) }
}
export function jsonLd(value: unknown) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
}
export function archive(source: string) {
  return (
    source === 'https://www.katzenherz.ch/blog/pirate' ||
    /^https:\/\/www\.katzenherz\.ch\/(kreta|elefsiaathen)#/.test(source)
  )
}
