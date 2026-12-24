import { giving } from '../giving'
import type { Locale } from '../i18n'
const de = {
  revoke: 'Einzug widerrufen',
  confirm: 'Widerruf bestätigen',
  revoking: 'Widerruf angefragt',
  revoked: 'Einzug widerrufen und bestätigt',
  confirmed: 'Vom Anbieter bestätigt',
  effect:
    'Weitere Abbuchungen für diese Patenschaft werden gestoppt. Bezahlte Zeiträume bleiben erhalten. Andere Patenschaften laufen weiter.',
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
    revoke: 'Revoke debit authorisation',
    confirm: 'Confirm revocation',
    revoking: 'Revocation requested',
    revoked: 'Debit authorisation revoked',
    confirmed: 'Confirmed by provider',
    effect:
      'Future charges for this agreement will stop. Paid periods and other sponsorships remain in place.',
    history: 'Paid periods',
    ended:
      'Full access has ended. Shared updates from your paid periods and personal notes remain visible.',
    overdue: 'Term ended',
    upcoming: 'Not started yet',
  },
  el: {
    revoke: 'Ανάκληση εξουσιοδότησης χρέωσης',
    confirm: 'Επιβεβαίωση ανάκλησης',
    revoking: 'Ζητήθηκε ανάκληση',
    revoked: 'Η εξουσιοδότηση ανακλήθηκε',
    confirmed: 'Επιβεβαίωση από τον πάροχο',
    effect:
      'Οι μελλοντικές χρεώσεις αυτής της αναδοχής σταματούν. Οι πληρωμένες περίοδοι και οι άλλες αναδοχές διατηρούνται.',
    history: 'Πληρωμένες περίοδοι',
    ended:
      'Η πλήρης πρόσβαση έληξε. Παραμένουν οι κοινές αναρτήσεις των πληρωμένων περιόδων σου και τα προσωπικά μηνύματα.',
    overdue: 'Η περίοδος έληξε',
    upcoming: 'Δεν έχει ξεκινήσει ακόμη',
  },
}

export function stopLabel(locale: Locale, state: 'cancelling' | 'cancelled', kind: string | null) {
  if (kind === 'revoke')
    return state === 'cancelled' ? coverage[locale].revoked : coverage[locale].revoking
  return giving[locale][state]
}
