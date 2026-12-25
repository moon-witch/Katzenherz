const de = {
  intro:
    'Manche sind kleine Abenteurer, andere suchen einfach ein warmes Plätzchen. Jede Katze hat ihre eigene Geschichte.',
  search: 'Nach einer Katze suchen …',
  surprise: 'Überrasch mich',
  meet: 'Geschichte lesen',
  close: 'Schliessen',
  quick: ['Sorgenkinder', 'Junge Katzen', 'Senioren', 'Auf Kreta', 'In Athen'],
  count: (n: number, filtered: boolean) =>
    n === 1
      ? 'Eine Katze zum Kennenlernen'
      : filtered
        ? n + ' Katzen passen zu deiner Suche'
        : n + ' Katzen zum Kennenlernen',
  apply: (n: number) => (n === 1 ? 'Eine Katze anzeigen' : n + ' Katzen anzeigen'),
  title: 'Ein kleines Stück',
  accent: 'Geborgenheit',
  support:
    'Mit CHF 15 im Monat hilfst du bei Futter und medizinischer Versorgung. Fotos und persönliche Nachrichten zeigen dir, wie es deiner Katze geht.',
  how: 'So funktioniert eine Patenschaft',
  saved: (name: string) => name + ' ist jetzt bei deinen Favoriten.',
  returning: 'Schon jemanden ins Herz geschlossen?',
  empty: 'Nanu, wo sind denn alle?',
  hint: 'Zu deiner Suche haben wir keine Katze gefunden. Probier einen anderen Namen oder wähle weniger Filter.',
  reset: 'Alle Katzen anzeigen',
  range: (a: number, b: number, n: number) => 'Katzen ' + a + '–' + b + ' von ' + n,
  next: 'Weitere Katzen entdecken',
  prev: 'Vorherige Seite',
}
export const album = {
  de: { ...de, close: 'Schließen' },
  'de-CH': de,
  en: {
    intro:
      'Some are little adventurers. Others just want a warm spot to curl up in. Every cat has a story.',
    search: 'Search by name …',
    surprise: 'Surprise me',
    meet: 'Read the story',
    close: 'Close',
    quick: ['Extra care', 'Young cats', 'Seniors', 'In Crete', 'In Athens'],
    count: (n: number, filtered: boolean) =>
      n === 1 ? 'One cat to meet' : filtered ? n + ' cats match your search' : n + ' cats to meet',
    apply: (n: number) => (n === 1 ? 'Show one cat' : 'Show ' + n + ' cats'),
    title: 'A little bit of',
    accent: 'comfort',
    support:
      'CHF 15 a month helps pay for food and veterinary care. Photos and personal updates show you how your cat is doing.',
    how: 'How sponsorship works',
    saved: (name: string) => name + ' is now in your favourites.',
    returning: 'Has someone caught your eye?',
    empty: 'Where did everyone go?',
    hint: 'No cats match your search. Try another name or remove a filter.',
    reset: 'Show all cats',
    range: (a: number, b: number, n: number) => 'Cats ' + a + '–' + b + ' of ' + n,
    next: 'Discover more cats',
    prev: 'Previous page',
  },
  el: {
    intro:
      'Άλλες αγαπούν την περιπέτεια, άλλες ψάχνουν μια ζεστή γωνιά. Κάθε γάτα έχει τη δική της ιστορία.',
    search: 'Αναζήτηση με όνομα …',
    surprise: 'Κάνε μου έκπληξη',
    meet: 'Διάβασε την ιστορία',
    close: 'Κλείσιμο',
    quick: ['Ιδιαίτερη φροντίδα', 'Νεαρές γάτες', 'Ηλικιωμένες', 'Στην Κρήτη', 'Στην Αθήνα'],
    count: (n: number, filtered: boolean) =>
      n === 1
        ? 'Μία γάτα'
        : filtered
          ? n + ' γάτες ταιριάζουν στην αναζήτηση'
          : n + ' γάτες για να γνωρίσεις',
    apply: (n: number) => (n === 1 ? 'Προβολή μίας γάτας' : 'Προβολή ' + n + ' γατών'),
    title: 'Λίγη',
    accent: 'ζεστασιά',
    support:
      'Με 15 CHF τον μήνα βοηθάς με την τροφή και την κτηνιατρική φροντίδα. Με φωτογραφίες και προσωπικά νέα μαθαίνεις πώς είναι η γάτα σου.',
    how: 'Πώς λειτουργεί η αναδοχή',
    saved: (name: string) => 'Προστέθηκε στα αγαπημένα σου η γάτα ' + name + '.',
    returning: 'Ξεχώρισες κάποια γάτα;',
    empty: 'Πού πήγαν όλες;',
    hint: 'Δεν βρέθηκαν γάτες. Δοκίμασε άλλο όνομα ή λιγότερα φίλτρα.',
    reset: 'Όλες οι γάτες',
    range: (a: number, b: number, n: number) => 'Γάτες ' + a + '–' + b + ' από ' + n,
    next: 'Γνώρισε κι άλλες γάτες',
    prev: 'Προηγούμενη σελίδα',
  },
}
