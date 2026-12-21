import type { Locale } from './i18n'
const de = {
  history: 'Bezahlte Zeiträume',
  ended:
    'Der volle Zugang ist abgelaufen. Gemeinsame Beiträge aus deinen bezahlten Zeiträumen und persönliche Nachrichten bleiben sichtbar.',
  overdue: 'Laufzeit beendet',
  upcoming: 'Noch nicht begonnen',
}
export const coverage: Record<Locale, typeof de> = {
  de,
  'de-CH': de,
  en: {
    history: 'Paid periods',
    ended:
      'Full access has ended. Shared updates from your paid periods and personal notes remain visible.',
    overdue: 'Term ended',
    upcoming: 'Not started yet',
  },
  el: {
    history: 'Πληρωμένες περίοδοι',
    ended:
      'Η πλήρης πρόσβαση έληξε. Παραμένουν οι κοινές αναρτήσεις των πληρωμένων περιόδων σου και τα προσωπικά μηνύματα.',
    overdue: 'Η περίοδος έληξε',
    upcoming: 'Δεν έχει ξεκινήσει ακόμη',
  },
}
