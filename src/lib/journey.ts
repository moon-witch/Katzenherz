import type { Campaign } from './server/content/campaigns'
import type { Locale } from './i18n'
const de = {
  projects: 'Spendenaktionen',
  project: 'Aktuelle Spendenaktion',
  open: 'Zur Spendenaktion',
  give: 'Für diese Aktion spenden',
  general: 'Allgemein an den Verein spenden',
  target: 'Wofür möchtest du spenden?',
  calc: 'Wie wird der Betrag berechnet?',
  failed: 'Spendenaktionen können gerade nicht geladen werden.',
  demo: 'Testaktion',
  review: 'Nur Vorschau · Zahlungen sind hier deaktiviert.',
  gift: 'Patenschaft verschenken',
  terms:
    'Du gestaltest die Urkunde selbst und zahlst einmalig CHF 45, CHF 90 oder CHF 180 für 3, 6 oder 12 Monate. Die Patenschaft endet automatisch.',
  free: 'Beim Anmelden wird nichts abgebucht.',
  all: 'Alle Katzen kennenlernen',
  updates: 'mit persönlichen Updates',
  story: 'Geschichte lesen',
  support: (name: string) => name + ' unterstützen',
  more: 'Alle Spendenaktionen',
  manage: 'Verwalten',
}
export const journey = {
  de,
  'de-CH': de,
  en: {
    projects: 'Campaigns',
    project: 'Current campaign',
    open: 'View campaign',
    give: 'Donate to this campaign',
    general: 'Give to the association',
    target: 'Choose a beneficiary',
    calc: 'How is this calculated?',
    failed: 'Campaigns are currently unavailable.',
    demo: 'Test campaign',
    review: 'Preview only · Payments disabled here.',
    gift: 'Give a sponsorship',
    terms:
      'Personal card included. Prepay CHF 45, CHF 90 or CHF 180 for 3, 6 or 12 months. No automatic renewal.',
    free: 'Signing in does not charge you.',
    all: 'Meet all the cats',
    updates: 'with personal updates',
    story: 'Read the story',
    support: (name: string) => 'Support ' + name,
    more: 'All campaigns',
    manage: 'Manage',
  },
  el: {
    projects: 'Δράσεις',
    project: 'Τρέχουσα δράση',
    open: 'Δείτε τη δράση',
    give: 'Δωρεά για αυτή τη δράση',
    general: 'Γενική δωρεά στον σύλλογο',
    target: 'Πού θέλεις να προσφέρεις;',
    calc: 'Πώς υπολογίζεται το ποσό;',
    failed: 'Οι δράσεις δεν είναι διαθέσιμες αυτή τη στιγμή.',
    demo: 'Δοκιμαστική δράση',
    review: 'Μόνο προεπισκόπηση · Οι πληρωμές είναι απενεργοποιημένες.',
    gift: 'Χάρισε μια αναδοχή',
    terms:
      'Με προσωπική κάρτα. Προπληρωμή 45 CHF, 90 CHF ή 180 CHF για 3, 6 ή 12 μήνες. Χωρίς αυτόματη ανανέωση.',
    free: 'Δεν χρεώνεσαι όταν συνδέεσαι.',
    all: 'Γνώρισε όλες τις γάτες',
    updates: 'με προσωπικές ενημερώσεις',
    story: 'Διάβασε την ιστορία',
    support: (name: string) => 'Στήριξε · ' + name,
    more: 'Όλες οι δράσεις',
    manage: 'Διαχείριση',
  },
}
export function appeal(c: Campaign, l: Locale, base = '/' + l) {
  const tr = l === 'de' ? null : c.translations?.[l]
  const demo = c.slug === 'winter' && !c.revision
  return {
    ...(tr || c),
    demo,
    lang: tr ? l : 'de',
    src: c.image ? '/api/campaigns/' + c.revision : demo ? '/photos/team.webp' : '',
    href: base + '/aktionen/' + c.slug,
  }
}
export function day(c: { closes: string; closedAt?: string | null }, l: Locale) {
  return new Date(c.closedAt ?? new Date(c.closes).getTime() - 1).toLocaleDateString(l, {
    timeZone: 'Europe/Zurich',
    dateStyle: 'long',
  })
}
