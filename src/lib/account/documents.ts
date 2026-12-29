import type { Locale } from '../i18n'
const de = {
  title: 'Spendenbescheinigungen',
  additional: 'Weiteres PDF herunterladen',
  hint: 'Hier findest du deine jährlichen Bescheinigungen als PDF. Beim Jahresabschluss bekommst du deine Bescheinigung auch per E-Mail.',
  current: 'Nach Jahresende',
  pending: 'Noch nicht ausgestellt',
  corrected: 'Korrigiert',
  download: 'PDF herunterladen',
  empty: 'Sobald deine erste Spende bestätigt ist, erscheint hier das Spendenjahr.',
  missing: 'Fehlt ein Jahr? Schreib uns',
  open: 'Anfrage offen · Gespräch ansehen',
  year: 'Welches Jahr fehlt?',
  next: 'Weiter',
  profile: 'Dein Profil',
  notifications: 'Post per E-Mail',
  privacy:
    'Diese E-Mails kannst du abwählen. Im Mitgliederbereich bleiben alle Nachrichten verfügbar. Über Zahlungen informieren wir dich immer.',
  personal: 'Persönliche Nachrichten',
  language: 'E-Mail-Sprache',
  conflict:
    'Deine E-Mail-Einstellungen haben sich inzwischen geändert. Prüfe die aktuellen Angaben und speichere erneut.',
}
export const documents: Record<Locale, typeof de> = {
  de,
  'de-CH': de,
  en: {
    title: 'Donation certificates',
    additional: 'Download additional PDF',
    hint: 'Download your annual certificates as PDFs. We’ll also email your certificate at year-end.',
    current: 'After year-end',
    pending: 'Not issued yet',
    corrected: 'Corrected',
    download: 'Download PDF',
    empty: 'Your first donation year will appear here once your payment is confirmed.',
    missing: 'Missing a year? Contact us',
    open: 'Request open · View conversation',
    year: 'Which year is missing?',
    next: 'Continue',
    profile: 'Your profile',
    notifications: 'Email notifications',
    privacy:
      'You can opt out of these emails. Messages remain available here and we’ll always email you about payments.',
    personal: 'Personal notes',
    language: 'Email language',
    conflict: 'Your email settings have changed. Review the current options and save again.',
  },
  el: {
    title: 'Βεβαιώσεις δωρεών',
    additional: 'Λήψη επιπλέον PDF',
    hint: 'Εδώ θα βρεις τις ετήσιες βεβαιώσεις σου σε PDF. Στο τέλος του έτους θα λάβεις τη βεβαίωση και με email.',
    current: 'Μετά το τέλος του έτους',
    pending: 'Δεν έχει εκδοθεί ακόμη',
    corrected: 'Διορθωμένη',
    download: 'Λήψη PDF',
    empty: 'Το έτος της πρώτης δωρεάς σου θα εμφανιστεί εδώ μόλις επιβεβαιωθεί η πληρωμή.',
    missing: 'Λείπει κάποιο έτος; Γράψε μας',
    open: 'Σε εκκρεμότητα · Δες τη συνομιλία',
    year: 'Ποια χρονιά λείπει;',
    next: 'Συνέχεια',
    profile: 'Το προφίλ σου',
    notifications: 'Ειδοποιήσεις email',
    privacy:
      'Μπορείς να απενεργοποιήσεις αυτά τα email. Τα μηνύματα παραμένουν διαθέσιμα εδώ. Για πληρωμές θα λαμβάνεις πάντα email.',
    personal: 'Προσωπικά μηνύματα',
    language: 'Γλώσσα email',
    conflict: 'Οι ρυθμίσεις email άλλαξαν. Έλεγξέ τες και αποθήκευσε ξανά.',
  },
}

export function certificateHelp(locale: Locale, year: number) {
  if (locale === 'en')
    return {
      title: 'Donation certificate ' + year,
      ask: 'Ask about ' + year,
      body: `Hello KatzenHerz team, could you check when my donation certificate for ${year} will be available? Thank you!`,
    }
  if (locale === 'el')
    return {
      title: 'Βεβαίωση δωρεών ' + year,
      ask: 'Ρώτησε για το ' + year,
      body: `Γεια σας! Θα ήθελα να μάθω πότε θα είναι διαθέσιμη η βεβαίωση δωρεών μου για το ${year}. Ευχαριστώ πολύ!`,
    }
  return {
    title: 'Spendenbescheinigung ' + year,
    ask: 'Für ' + year + ' nachfragen',
    body: `Liebes KatzenHerz-Team, könnt ihr bitte nachsehen, wann meine Spendenbescheinigung für ${year} bereit ist? Vielen Dank!`,
  }
}
