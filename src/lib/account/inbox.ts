import type { Locale } from '../i18n'
const de = {
  intro:
    'Schreib uns direkt oder wähle deine Patenkatze für eine private Frage. Hier findest du deine Nachrichten und unsere Antworten.',
  write: 'Dem Team schreiben',
  contact: 'KatzenHerz',
  guest:
    'Schon einen Account? Melde dich innerhalb einer Stunde in diesem Browser mit derselben E-Mail-Adresse an, um die Nachricht unter „Nachrichten“ zu speichern.',
  saved: 'Nachricht im Mitgliederbereich ansehen',
  hint: 'Mit deiner Account-Adresse findest du den Austausch auch unter „Nachrichten“.',
  failed: 'Deine Spendenzahlung ist diesmal nicht angekommen.',
  details: 'Klicke hier, um das direkt zu beheben',
}
export const inbox: Record<Locale, typeof de> = {
  de,
  'de-CH': de,
  en: {
    intro:
      'Write to the team or choose a cat you sponsor to ask a private question. Your messages and our replies appear here.',
    write: 'Write to the team',
    contact: 'KatzenHerz',
    guest:
      'Already have an account? Sign in within an hour in this browser with the same email address to save this message in Messages.',
    saved: 'View message in your account',
    hint: 'Use your account email to see the conversation in Messages.',
    failed: 'Your payment didn’t go through this time. Thank you for thinking of our cats!',
    details: 'View payment',
  },
  el: {
    intro:
      'Γράψε μας απευθείας ή επίλεξε τη γάτα που στηρίζεις για μια ιδιωτική ερώτηση. Εδώ θα βρεις τα μηνύματα και τις απαντήσεις μας.',
    write: 'Γράψε στην ομάδα',
    contact: 'KatzenHerz',
    guest:
      'Έχεις λογαριασμό; Συνδέσου εντός μίας ώρας από το ίδιο πρόγραμμα περιήγησης με το ίδιο email για να αποθηκεύσεις το μήνυμα στα Μηνύματα.',
    saved: 'Δες το μήνυμα',
    hint: 'Χρησιμοποίησε το email του λογαριασμού σου για να δεις τη συζήτηση στα Μηνύματα.',
    failed:
      'Η πληρωμή σου δεν ολοκληρώθηκε αυτή τη φορά. Ευχαριστούμε που σκέφτεσαι τις γάτες μας!',
    details: 'Προβολή πληρωμής',
  },
}
