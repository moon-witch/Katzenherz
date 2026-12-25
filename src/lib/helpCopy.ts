// Caregiver figures are estimates from the Chania and Peristeri reports.
// Keep the two groups in Peristeri separate in the underlying figures.
const counts = { chania: 200, apartment: 50, outside: 60 }
export const careCounts = [counts.chania, counts.apartment + counts.outside]
const de = {
  intro:
    'Vor und nach ihrer Schicht versorgt Dora die Katzen in Peristeri. Mit deiner Hilfe bringt sie Futter und Medikamente mit.',
  pick: 'Katze auswählen',
  jump: 'Wie möchtest du helfen?',
  choose: ['Welche Hilfe', 'passt zu dir?'],
  terms: ['CHF 15 pro Monat', 'Dein Wunschbetrag', '3, 6 oder 12 Monate'],
  benefits: [
    'Erhalte Fotos und Nachrichten von deiner Katze.',
    'Für den Verein oder eine Aktion. Auch ohne Konto.',
    'Eine Patenschaft mit Karte. Endet automatisch.',
  ],
  gift: 'Freude verschenken',
  effect: ['Was deine Hilfe', 'möglich macht'],
  vet: [
    'Medizinische Hilfe',
    'Wenn eine Katze krank wird, helfen Medikamente und der Besuch beim Tierarzt.',
  ],
  prevent: [
    'Weniger Leid',
    'Wir lassen Katzen kastrieren und kümmern uns um Kitten, die allein kaum eine Chance hätten.',
  ],
  approx: 'Rund',
  cats: 'Katzen',
  carers: [
    'versorgt Piroska täglich in mehr als 15 Kolonien in Chania auf Kreta.',
    'betreut Dora in Peristeri. Rund 50 leben in der Katzenwohnung, etwa 60 draussen.',
  ],
  results: ['Was wir gemeinsam', 'geschafft haben'],
  thanks:
    'Danke an alle, die unsere Aktionen mitgetragen haben. Hier siehst du, wie viel zusammengekommen ist.',
  questions: ['Vielleicht fragst du dich', 'noch …'],
  guest: 'Kann ich auch ohne Konto spenden?',
  money: 'Was passiert mit meiner Spende?',
  updates: 'Wie erfahre ich, wie es meiner Katze geht?',
  signIn: 'Melde dich an und wähle eine Katze und ein Startdatum aus.',
  present: 'Wie funktioniert eine Geschenkpatenschaft?',
  contact: 'Noch eine Frage? Pascale hilft dir gerne weiter.',
  write: 'Schreib uns',
}
export const helpCopy = {
  de: { ...de, carers: de.carers.map((text) => text.replace('draussen', 'draußen')) },
  'de-CH': de,
  en: {
    intro:
      'Dora checks on the cats in Peristeri before and after each shift. In Crete, Piroska takes cats to the vet by bicycle. Your support helps both women have what they need.',
    pick: 'Choose a cat',
    jump: 'How would you like to help?',
    choose: ['Find your way', 'to help'],
    terms: ['CHF 15 a month', 'Any amount', '3, 6 or 12 months'],
    benefits: [
      'Follow a cat’s life with photos and personal updates.',
      'Help the association or choose a campaign. No account needed.',
      'Give a sponsorship with a personal card. It ends automatically.',
    ],
    gift: 'Give a gift',
    effect: ['What your help', 'makes possible'],
    vet: [
      'Medical care',
      'When a cat falls ill, your support helps pay for medicine and visits to the vet.',
    ],
    prevent: [
      'Less suffering',
      'We arrange neutering and care for kittens who would struggle on their own.',
    ],
    approx: 'About',
    cats: 'cats',
    carers: [
      'are fed by Piroska every day across more than 15 colonies in Chania, Crete.',
      'are cared for by Dora in Peristeri. Around 50 live in the cat apartment and 60 outside.',
    ],
    results: ['What we’ve achieved', 'together'],
    thanks: 'Thank you to everyone who supported our campaigns. Here’s how much we raised.',
    questions: ['You might be', 'wondering …'],
    guest: 'Can I donate without an account?',
    money: 'How is my donation used?',
    updates: 'How will I hear about my cat?',
    signIn: 'Sign in to choose a cat and a start date.',
    present: 'How does a gift sponsorship work?',
    contact: 'Still have questions? Pascale will be happy to help.',
    write: 'Write to us',
  },
  el: {
    intro:
      'Πριν και μετά τη βάρδια της, η Δώρα φροντίζει τις γάτες στο Περιστέρι. Στην Κρήτη, η Πιρόσκα πηγαίνει τις γάτες στον κτηνίατρο με το ποδήλατο. Με τη βοήθειά σου έχουν όσα χρειάζονται.',
    pick: 'Διάλεξε γάτα',
    jump: 'Πώς θέλεις να βοηθήσεις;',
    choose: ['Ποιος τρόπος', 'σου ταιριάζει;'],
    terms: ['15 CHF τον μήνα', 'Ποσό της επιλογής σου', '3, 6 ή 12 μήνες'],
    benefits: [
      'Παρακολούθησε τη ζωή μιας γάτας με φωτογραφίες και προσωπικά νέα.',
      'Στήριξε τον σύλλογο ή μια δράση, ακόμη και χωρίς λογαριασμό.',
      'Χάρισε μια αναδοχή με προσωπική κάρτα. Λήγει αυτόματα.',
    ],
    gift: 'Χάρισε χαρά',
    effect: ['Τι προσφέρει', 'η βοήθειά σου'],
    vet: [
      'Ιατρική φροντίδα',
      'Όταν μια γάτα αρρωσταίνει, βοηθάς να καλυφθούν τα φάρμακα και οι επισκέψεις στον κτηνίατρο.',
    ],
    prevent: [
      'Λιγότερος πόνος',
      'Φροντίζουμε για στειρώσεις και περιθάλπουμε γατάκια που δύσκολα θα επιβίωναν μόνα τους.',
    ],
    approx: 'Περίπου',
    cats: 'γάτες',
    carers: [
      'ταΐζει η Πιρόσκα καθημερινά σε περισσότερες από 15 αποικίες στα Χανιά.',
      'φροντίζει η Δώρα στο Περιστέρι. Περίπου 50 ζουν στο διαμέρισμα και 60 έξω.',
    ],
    results: ['Όσα καταφέραμε', 'μαζί'],
    thanks: 'Ευχαριστούμε όσους στήριξαν τις δράσεις μας. Δες πόσα συγκεντρώσαμε.',
    questions: ['Ίσως', 'αναρωτιέσαι …'],
    guest: 'Μπορώ να κάνω δωρεά χωρίς λογαριασμό;',
    money: 'Πού πηγαίνει η δωρεά μου;',
    updates: 'Πώς θα μαθαίνω νέα της γάτας μου;',
    signIn: 'Συνδέσου και διάλεξε γάτα και ημερομηνία έναρξης.',
    present: 'Πώς λειτουργεί η αναδοχή ως δώρο;',
    contact: 'Έχεις άλλη ερώτηση; Η Πασκάλ θα χαρεί να σε βοηθήσει.',
    write: 'Γράψε μας',
  },
}
