const de = {
  intro:
    'Auf den Straßen Griechenlands leben viele Katzen. Mit einer Patenschaft ab CHF 15 im Monat hilfst du uns, sie zu versorgen.',
  action: 'Unsere Katzen kennenlernen',
  items: [
    [
      'Ein voller Napf',
      'Damit Piroska und Dora auch morgen wieder mit Futter zu den Katzen kommen.',
    ],
    [
      'Hilfe, wenn es weh tut',
      'Dein Beitrag hilft bei Kastrationen und bei der Behandlung kranker und verletzter Katzen.',
    ],
    [
      'Nachrichten von deiner Katze',
      'Ein Foto, ein kleiner Fortschritt. So erlebst du mit, wie es deiner Katze geht.',
    ],
  ],
}
export const mission = {
  de,
  'de-CH': { ...de, intro: de.intro.replace('ß', 'ss') },
  en: {
    intro:
      'Many cats live on the streets of Greece. You can help care for them by sponsoring a cat from CHF 15 a month.',
    action: 'Meet our cats',
    items: [
      ['A full bowl', 'Piroska and Dora bring food to the cats in their colonies every day.'],
      ['Help when it hurts', 'We pay for neutering and help when a cat is ill or injured.'],
      [
        'News from your cat',
        'As a sponsor you receive photos and personal updates about your cat.',
      ],
    ],
  },
  el: {
    intro:
      'Πολλές γάτες ζουν στους δρόμους της Ελλάδας. Με αναδοχή από 15 CHF τον μήνα μας βοηθάς να τις φροντίζουμε.',
    action: 'Γνώρισε τις γάτες μας',
    items: [
      ['Ένα γεμάτο μπολ', 'Η Πιρόσκα και η Ντόρα ταΐζουν καθημερινά τις γάτες στις αποικίες τους.'],
      ['Ιατρική φροντίδα', 'Καλύπτουμε στειρώσεις και βοηθάμε άρρωστες ή τραυματισμένες γάτες.'],
      [
        'Νέα από τη γάτα σου',
        'Μαθαίνεις πώς είναι η γάτα σου μέσα από φωτογραφίες και προσωπικά νέα.',
      ],
    ],
  },
}
