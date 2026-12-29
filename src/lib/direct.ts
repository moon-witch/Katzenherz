import type { Locale } from './i18n'

export type Entry = { date: string; amount: number; purpose: string }
export type Term = {
  animal: string
  starts: string
  ends: string | null
  amount: number
  label: string
  status: string | null
  switched: boolean
  available: boolean
}
export type Donor = {
  id: string
  version: string
  name: string
  email: string
  language: Locale
  phone: string
  address: string
  history: Entry[]
  terms: Term[]
  delivery: 'draft' | 'sent' | 'failed' | 'sending' | 'accepted'
  sent: string | null
  expired: boolean
}

const de = {
  subject: 'Deine Einladung zum Mitgliederbereich von KatzenHerz',
  welcome:
    'Danke, dass du die Katzen schon unterstützt! Pascale lädt dich ein, deine bisherige Unterstützung mit deinem Mitgliederbereich zu verbinden.',
  instructions:
    'Melde dich innerhalb von 14 Tagen mit dieser E-Mail-Adresse an. Gib den Code aus der zweiten E-Mail ein und bestätige die Verknüpfung im Mitgliederbereich.',
  unchanged:
    'Deine bisherigen Zahlungen bleiben unverändert. Für deine Überweisungen richten wir keinen automatischen Einzug ein. Online-Patenschaften laufen wie vereinbart weiter.',
  accept: 'Mit meinem Account verbinden',
  history: 'Bisherige Spenden über Pascale',
  plans: 'Patenschaften über Pascale',
  switch: 'Auf monatliche Onlinezahlung wechseln',
  confirm:
    'Ich möchte auf Onlinezahlung wechseln. Ich habe meine bisherigen Zahlungen mit Pascale abgestimmt und einen allfälligen Dauerauftrag selbst gestoppt.',
  switched: 'Auf Onlinezahlung umgestellt',
  pending: 'Zahlung in Prüfung',
  problem:
    'Bitte lade die Seite neu oder melde dich bei Pascale, damit wir deine Angaben prüfen können.',
  contact: 'Pascale kontaktieren',
  until: 'bis',
  since: 'ab',
  month: 'pro Monat',
}
const copy: Record<Locale, typeof de> = {
  de,
  'de-CH': de,
  en: {
    subject: 'Your invitation to the KatzenHerz members’ area',
    welcome:
      'Thank you for already helping the cats! Pascale invites you to link your existing support to your members’ area.',
    instructions:
      'Sign in with this email address within 14 days. Enter the code from the second email and confirm the link in your members’ area.',
    unchanged:
      'Your existing payments stay as they are. We won’t collect your bank transfers automatically. Existing online sponsorships continue as agreed.',
    accept: 'Link to my account',
    history: 'Previous donations through Pascale',
    plans: 'Sponsorships through Pascale',
    switch: 'Switch to monthly online payments',
    confirm:
      'I want to switch to online payments. I have coordinated my previous payments with Pascale and stopped any standing order myself.',
    switched: 'Switched to online payments',
    pending: 'Payment under review',
    problem: 'Please reload or contact Pascale so we can review your details.',
    contact: 'Contact Pascale',
    until: 'until',
    since: 'from',
    month: 'per month',
  },
  el: {
    subject: 'Πρόσκληση στον χώρο μελών του KatzenHerz',
    welcome:
      'Σε ευχαριστούμε που στηρίζεις ήδη τις γάτες! Η Πασκάλ σε προσκαλεί να συνδέσεις τη στήριξή σου με τον χώρο μελών.',
    instructions:
      'Συνδέσου με αυτό το email μέσα σε 14 ημέρες. Πληκτρολόγησε τον κωδικό από το δεύτερο μήνυμα και επιβεβαίωσε τη σύνδεση στον χώρο μελών.',
    unchanged:
      'Οι πληρωμές σου δεν αλλάζουν. Δεν θα χρεώνεσαι αυτόματα για τις τραπεζικές σου μεταφορές. Οι ηλεκτρονικές αναδοχές σου συνεχίζονται όπως πριν.',
    accept: 'Σύνδεση με τον λογαριασμό μου',
    history: 'Παλαιότερες δωρεές μέσω της Πασκάλ',
    plans: 'Αναδοχές μέσω της Πασκάλ',
    switch: 'Μετάβαση σε μηνιαία ηλεκτρονική πληρωμή',
    confirm:
      'Επιθυμώ ηλεκτρονικές πληρωμές. Έχω συνεννοηθεί με την Πασκάλ και έχω ακυρώσει τυχόν πάγια εντολή.',
    switched: 'Ηλεκτρονική πληρωμή',
    pending: 'Η πληρωμή ελέγχεται',
    problem: 'Ανανέωσε τη σελίδα ή επικοινώνησε με την Πασκάλ για έλεγχο.',
    contact: 'Επικοινωνία με την Πασκάλ',
    until: 'έως',
    since: 'από',
    month: 'τον μήνα',
  },
}
export const directCopy = (l: Locale) => copy[l]
export function invitation(l: Locale, origin: string) {
  const t = copy[l]
  return {
    subject: t.subject,
    text: [
      t.welcome,
      t.instructions,
      origin + '/' + l + '/mein-bereich',
      t.unchanged,
      origin + '/' + l + '/kontakt',
      'Pascale · KatzenHerz',
    ].join('\n\n'),
  }
}

export type InvitationAccount = {
  online: { animal: string; id: string }[]
  id: string
  name: string
  email: string
  language: Locale | null
  donor: string | null
}
