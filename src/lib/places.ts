import type { Locale } from './i18n'

const greek: Record<string, string> = {
  Griechenland: 'Ελλάδα',
  Chania: 'Χανιά',
  Peristeri: 'Περιστέρι',
  Elefsina: 'Ελευσίνα',
  Patras: 'Πάτρα',
  Athen: 'Αθήνα',
  Athens: 'Αθήνα',
  Kreta: 'Κρήτη',
  Crete: 'Κρήτη',
}

// Keep filter values and editorial location keys unchanged.
export function placeName(value: string, locale: Locale) {
  if (locale === 'el') return Object.hasOwn(greek, value) ? greek[value] : value
  if (locale === 'en')
    return value === 'Griechenland'
      ? 'Greece'
      : value === 'Athen'
        ? 'Athens'
        : value === 'Kreta'
          ? 'Crete'
          : value
  return value
}
