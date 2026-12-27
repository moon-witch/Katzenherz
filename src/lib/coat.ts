import type { Locale } from './i18n'

export const coats = ['black', 'white', 'grey', 'ginger', 'tabby', 'tuxedo', 'mixed'] as const
export type Coat = (typeof coats)[number]

const german = {
  black: 'Schwarz',
  white: 'Weiß',
  grey: 'Grau',
  ginger: 'Rot / Creme',
  tabby: 'Getigert',
  tuxedo: 'Schwarz-weiß',
  mixed: 'Dreifarbig / Schildpatt',
}
export const coatLabels: Record<Locale, Record<Coat, string>> = {
  de: german,
  'de-CH': { ...german, white: 'Weiss', tuxedo: 'Schwarz-weiss' },
  en: {
    black: 'Black',
    white: 'White',
    grey: 'Grey',
    ginger: 'Ginger / cream',
    tabby: 'Tabby',
    tuxedo: 'Black and white',
    mixed: 'Calico / tortoiseshell',
  },
  el: {
    black: 'Μαύρο',
    white: 'Λευκό',
    grey: 'Γκρι',
    ginger: 'Πορτοκαλί / κρεμ',
    tabby: 'Τιγρέ',
    tuxedo: 'Ασπρόμαυρο',
    mixed: 'Τρίχρωμο / ταρταρούγα',
  },
}
