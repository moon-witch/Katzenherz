import type { Locale } from './i18n'
const de = {
  sponsor: 'Patenschaft übernehmen',
  title: 'Deine Patenschaft',
  donate: 'Spenden',
  donation: 'Einmalige Spende',
  intro:
    'Mit deiner einmaligen Spende hilfst du uns, Futter und Tierarztbesuche zu bezahlen. Du brauchst dafür keinen Account.',
  association: 'KatzenHerz · Verein',
  receiptEmail: 'E-Mail für deine Spendenbestätigung',
  amount: 'Betrag in CHF',
  paused: 'Neue Zahlungen sind hier vorübergehend pausiert.',
  method: 'Wie möchtest du bezahlen?',
  consent: 'Ich erlaube die monatliche Abbuchung von {amount} bis zu meiner Kündigung.',
  submit: 'Weiter',
  local: 'Lokale Simulation · Kein echtes Geld',
  invalid: 'Bitte Angaben und Verfügbarkeit prüfen.',
  next: 'Nächste Zahlung',
  until: 'Bezahlt bis',
  receipt: 'Wir schicken dir die Bestätigung deiner einmaligen Spende per E-Mail.',
  certificate:
    'Wir schicken allen Spenderinnen und Spendern einmal im Jahr eine Spendenbescheinigung.',
  pending: 'Bestätigung ausstehend',
  paid: 'Zahlung bestätigt',
  failed: 'Zahlung fehlgeschlagen',
  review: 'In Prüfung',
  refunded: 'Erstattet',
  refresh: 'Status aktualisieren',
  plans: 'Meine Patenschaften',
  billing: 'Zahlungen und Laufzeiten',
  stop: 'Patenschaft kündigen',
  confirm: 'Kündigung bestätigen',
  cancelled: 'Gekündigt',
  cancelling: 'Kündigung angefragt',
  overdue:
    'Bei einem offenen Monatsbeitrag erinnern wir dich einmal per E-Mail. Bleibt die Zahlung offen, endet die Patenschaft automatisch 14 Tage nach dieser E-Mail.',
  grace: 'Zugang zu neuen Beiträgen bis',
  history: 'Zahlungsverlauf',
  total: 'Bestätigte Onlinezahlungen abzüglich Erstattungen',
  reference: 'Referenz',
  closed: 'Geschlossen',
  goal: 'Ziel',
  by: 'Bis',
  retry: 'Erneut versuchen',
  choose: 'Zur Auswahl',
  active: 'Aktiv',
  updates: 'Neuigkeiten',
  overview: 'Übersicht',
  preferences: 'Benachrichtigungen',
  empty: 'Noch keine Einträge',
  save: 'Einstellungen speichern',
}
export const giving: Record<Locale, typeof de> = {
  de,
  'de-CH': de,
  en: {
    sponsor: 'Become a sponsor',
    title: 'Your sponsorship',
    donate: 'Donate',
    donation: 'One-time donation',
    intro:
      'Your one-time donation helps us pay for food and vet visits. You don’t need an account to donate.',
    association: 'KatzenHerz association',
    receiptEmail: 'Email for your donation confirmation',
    amount: 'Amount in CHF',
    paused: 'New payments are temporarily paused here.',
    method: 'How would you like to pay?',
    consent: 'I authorise a monthly charge of {amount} until I cancel.',
    submit: 'Continue',
    local: 'Local simulation · No real payment',
    invalid: 'Check your details and availability.',
    next: 'Next payment',
    until: 'Paid until',
    receipt: 'We’ll email you confirmation of your one-time donation.',
    certificate: 'We send every donor a donation certificate once a year.',
    pending: 'Awaiting confirmation',
    paid: 'Payment confirmed',
    failed: 'Payment failed',
    review: 'Under review',
    refunded: 'Refunded',
    refresh: 'Refresh status',
    plans: 'My sponsorships',
    billing: 'Payments and terms',
    stop: 'Cancel sponsorship',
    confirm: 'Confirm cancellation',
    cancelled: 'Cancelled',
    cancelling: 'Cancellation requested',
    overdue:
      'We send one email reminder. If the payment remains outstanding, your sponsorship ends automatically 14 days after that email.',
    grace: 'Access to new posts until',
    history: 'Payment history',
    total: 'Confirmed online payments less refunds',
    reference: 'Reference',
    closed: 'Closed',
    goal: 'Goal',
    by: 'Until',
    retry: 'Try again',
    choose: 'Choose',
    active: 'Active',
    updates: 'Updates',
    overview: 'Overview',
    preferences: 'Notifications',
    empty: 'Nothing here yet',
    save: 'Save preferences',
  },
  el: {
    sponsor: 'Γίνε ανάδοχος',
    title: 'Η αναδοχή σου',
    donate: 'Δωρεά',
    donation: 'Εφάπαξ δωρεά',
    intro:
      'Με την εφάπαξ δωρεά σου μας βοηθάς να καλύψουμε τα έξοδα για τροφή και επισκέψεις στον κτηνίατρο. Δεν χρειάζεσαι λογαριασμό.',
    association: 'Σύλλογος KatzenHerz',
    receiptEmail: 'Email για την επιβεβαίωση της δωρεάς σου',
    amount: 'Ποσό σε CHF',
    paused: 'Οι νέες πληρωμές έχουν ανασταλεί προσωρινά.',
    method: 'Πώς θέλεις να πληρώσεις;',
    consent: 'Επιτρέπω τη μηνιαία χρέωση {amount} μέχρι να ακυρώσω.',
    submit: 'Συνέχεια',
    local: 'Τοπική προσομοίωση · Καμία πραγματική χρέωση',
    invalid: 'Έλεγξε τα στοιχεία και τη διαθεσιμότητα.',
    next: 'Επόμενη πληρωμή',
    until: 'Πληρωμή έως',
    receipt: 'Θα λάβεις επιβεβαίωση της εφάπαξ δωρεάς σου με email.',
    certificate: 'Στέλνουμε σε κάθε δωρητή και δωρήτρια βεβαίωση δωρεάς μία φορά τον χρόνο.',
    pending: 'Αναμονή επιβεβαίωσης',
    paid: 'Επιβεβαίωση πληρωμής',
    failed: 'Αποτυχία πληρωμής',
    review: 'Υπό εξέταση',
    refunded: 'Επιστροφή χρημάτων',
    refresh: 'Ανανέωση κατάστασης',
    plans: 'Οι αναδοχές μου',
    billing: 'Πληρωμές και διάρκεια',
    stop: 'Ακύρωση αναδοχής',
    confirm: 'Επιβεβαίωση ακύρωσης',
    cancelled: 'Ακυρώθηκε',
    cancelling: 'Αίτημα ακύρωσης',
    overdue:
      'Στέλνουμε μία υπενθύμιση με email. Αν η πληρωμή παραμένει σε εκκρεμότητα, η αναδοχή λήγει αυτόματα 14 ημέρες μετά το email.',
    grace: 'Πρόσβαση σε νέες αναρτήσεις έως',
    history: 'Ιστορικό πληρωμών',
    total: 'Επιβεβαιωμένες ηλεκτρονικές πληρωμές μείον τις επιστροφές',
    reference: 'Αναφορά',
    closed: 'Έκλεισε',
    goal: 'Στόχος',
    by: 'Έως',
    retry: 'Νέα προσπάθεια',
    choose: 'Επιλογή',
    active: 'Ενεργή',
    updates: 'Νέα',
    overview: 'Επισκόπηση',
    preferences: 'Ειδοποιήσεις',
    empty: 'Δεν υπάρχουν εγγραφές',
    save: 'Αποθήκευση',
  },
}
export function money(locale: Locale, amount: number, currency = 'CHF') {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    currencyDisplay: 'code',
  }).format(amount / 100)
}
export function when(locale: Locale, date: string) {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Europe/Zurich',
  }).format(new Date(date))
}

// The two fixed price lists share a face value. This is not a settlement conversion.
export function price(amount: number | string, currency: string) {
  return currency === 'EUR' ? `EUR ${amount} (CHF ${amount})` : `CHF ${amount}`
}

export function offerMoney(locale: Locale, amount: number, currency: string) {
  const original = money(locale, amount)
  return currency === 'EUR' ? `${money(locale, amount, 'EUR')} (${original})` : original
}

export function priceText(text: string, currency: string) {
  if (currency !== 'EUR') return text
  return text.replace(/CHF (\d+)|(\d+) CHF|15 Franken|CHF/g, (match, before, after) => {
    if (before) return price(before, currency)
    if (after) return `${after} EUR (${after} CHF)`
    return match === '15 Franken' ? '15 Euro (CHF 15)' : 'EUR'
  })
}
export function campaignMoney(
  locale: Locale,
  amount: number,
  settings: { currency: string; eurRate: number | null },
) {
  if (settings.currency === 'EUR' && settings.eurRate)
    return (
      '≈ ' +
      money(locale, Math.round(amount / settings.eurRate), 'EUR') +
      ' (' +
      money(locale, amount) +
      ')'
    )
  return money(locale, amount)
}
