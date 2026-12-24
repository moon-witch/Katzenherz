// Caregiver portraits and reporting from https://www.katzenherz.ch/kreta
// and https://www.katzenherz.ch/elefsiaathen. Pascale's words from the home page.
const de = {
  title: ['Ein kleines Herz.', 'Eine grosse Chance.'],
  intro:
    'Auf Griechenlands Straßen beginnt Vertrauen oft mit einem vollen Napf. Mit einer Patenschaft für CHF 15 im Monat hilfst du, eine Katze zu versorgen.',
  once: 'Einmalig spenden',
  meet: 'Eine Katze kennenlernen',
  impact: ['Was deine', '15 Franken', 'bewirken'],
  monthly: 'Jeden Monat ein kleiner Beitrag. Jeden Tag ein bisschen mehr Sicherheit.',
  shelter: 'Einen warmen Platz schenken',
  thanks: 'Danke, dass du mit uns hilfst!',
  piroska:
    'In Chania verteilt Piroska täglich Futter an rund 200 Katzen. Auch zum Tierarzt geht es mit Piroska auf dem Fahrrad.',
  dora: 'Vor und nach jeder Schicht schaut Dora in der Katzenwohnung in Peristeri vorbei. Für manche ihrer chronisch kranken Schützlinge ist sie ein Zuhause fürs Leben.',
  day: {
    piroska: [
      'Piroskas tägliche Runde',
      'Neben ihrer Arbeit versorgt die 67-jährige Piroska auf Kreta mehr als 15 Katzenkolonien. Entdeckt sie einen Neuankömmling, organisiert sie möglichst bald einen Termin zur Kastration.',
      'Kranke Katzen und besonders gefährdete Kitten nimmt Piroska mit nach Hause. Dort päppelt sie die Kleinen auf und sucht für sie ein Zuhause.',
    ],
    dora: [
      'Ein Tag mit Dora',
      'In einem Vorort von Athen hat Dora eigens eine Wohnung für rund 50 Katzen gemietet. Dort füttert sie ihre Schützlinge, macht sauber und gibt Medikamente. Viele brauchen dauerhaft Spezialfutter und tierärztliche Kontrollen.',
      'Draussen warten in mehreren Kolonien noch rund 60 Katzen auf sie. Für die Kosten übernimmt Dora oft Extraschichten. Auch für verletzte Tiere und kleine Kitten findet sie Zeit.',
    ],
  },
  quote: 'Ihr sollt wissen, wem ihr helft und was eure Unterstützung bewirkt.',
  about: 'Mehr über uns',
  veranda: 'Ein Bettchen für Bandito',
  bandito:
    'Eines Nachts kam Bandito mit Zahnschmerzen zu Piroska. Sie brachte ihn gleich zum Tierarzt. Acht Zähne mussten raus. Danach kuschelte er sich auf ihrer Veranda ins Bettchen und liess sich ausgiebig streicheln.',
  story: 'Pirate geht es wieder gut',
  recovery:
    'Als es Pirate immer schlechter ging, suchte Dora in mehreren Kliniken nach Hilfe. Dann fand ein Tierarzt eine Zyste in seinem operierten Auge. Nach einer weiteren Operation ging es dem kleinen Kater endlich wieder gut.',
  closing: ['Vielleicht beginnt hier', 'eure Geschichte.'],
  invitation:
    'Eine Katze in Griechenland, ein Mensch in der Ferne. Mit deiner Patenschaft begleitest du sie durch ihren Alltag.',
  empty: 'Auch ohne Patenschaft kannst du helfen. Deine Spende bezahlt Futter und Tierarztbesuche.',
}
export const homeCopy = {
  de: {
    ...de,
    day: { ...de.day, dora: de.day.dora.map((line) => line.replace('Draussen', 'Draußen')) },
    bandito: de.bandito.replace('liess', 'ließ'),
    title: ['Ein kleines Herz.', 'Eine große Chance.'],
  },
  'de-CH': { ...de, intro: de.intro.replace('ß', 'ss') },
  en: {
    title: ['A little heart.', 'A big chance.'],
    intro:
      'On the streets of Greece, trust often starts with a full bowl. A sponsorship of CHF 15 a month helps care for a cat.',
    once: 'Give once',
    meet: 'Meet a cat',
    impact: ['What your', 'CHF 15', 'can do'],
    monthly: 'A small gift each month brings a little more security every day.',
    shelter: 'Give a warm place to sleep',
    thanks: 'Thank you for helping!',
    piroska:
      'In Chania, Piroska feeds around 200 cats every day. When one needs a vet, she takes them there by bicycle.',
    dora: 'Before and after each shift, Dora visits the flat she rents for cats in Peristeri. For some with chronic illnesses, it is a home for life.',
    day: {
      piroska: [
        'On the rounds with Piroska',
        'Alongside her job, 67-year-old Piroska looks after more than 15 colonies on Crete. When a new cat arrives, she arranges a neutering appointment as soon as possible.',
        'She takes sick cats and vulnerable kittens home, nurses them back to health and looks for families to adopt them.',
      ],
      dora: [
        'A day with Dora',
        'In a suburb of Athens, Dora rents a flat for around 50 cats. She feeds them, cleans up and gives medication. Many need special food and regular vet visits for life.',
        'Another 60 or so cats wait for her outdoors in several colonies. Dora often works extra shifts to cover the costs and still takes in injured cats and kittens.',
      ],
    },
    quote: 'We want you to know who you’re helping and what your support achieves.',
    about: 'More about us',
    veranda: 'A bed for Bandito',
    bandito:
      'One night Bandito came to Piroska with a sore mouth. She took him straight to the vet, who had to remove eight teeth. Afterwards he curled up on her veranda and settled in for a cuddle.',
    story: 'Pirate is feeling better',
    recovery:
      'When Pirate got sick, Dora took him to several clinics. A vet finally found a cyst in the eye he’d had surgery on. After another operation, Pirate was himself again.',
    closing: ['Perhaps this is where', 'your story begins.'],
    invitation:
      'One cat in Greece, one friend far away. As a sponsor, you can be part of their everyday life.',
    empty: 'You can help without a sponsorship too. Your donation pays for food and vet visits.',
  },
  el: {
    title: ['Μια μικρή καρδιά.', 'Μια μεγάλη ευκαιρία.'],
    intro:
      'Στους δρόμους της Ελλάδας η εμπιστοσύνη συχνά ξεκινά με ένα γεμάτο μπολ. Με αναδοχή 15 CHF τον μήνα βοηθάς στη φροντίδα μιας γάτας.',
    once: 'Εφάπαξ δωρεά',
    meet: 'Γνώρισε μια γάτα',
    impact: ['Τι προσφέρεις με', '15 CHF', 'τον μήνα'],
    monthly: 'Μια μικρή προσφορά κάθε μήνα χαρίζει λίγη περισσότερη ασφάλεια κάθε μέρα.',
    shelter: 'Χάρισε ένα ζεστό καταφύγιο',
    thanks: 'Ευχαριστούμε για τη στήριξη!',
    piroska:
      'Στα Χανιά η Πιρόσκα ταΐζει καθημερινά περίπου 200 γάτες. Όταν κάποια χρειάζεται κτηνίατρο, την πηγαίνει με το ποδήλατο.',
    dora: 'Πριν και μετά τη βάρδια της η Ντόρα επισκέπτεται το διαμέρισμα που νοικιάζει για τις γάτες στο Περιστέρι. Για κάποιες με χρόνιες παθήσεις είναι το παντοτινό τους σπίτι.',
    day: {
      piroska: [
        'Η καθημερινή διαδρομή της Πιρόσκα',
        'Παράλληλα με τη δουλειά της, η 67χρονη Πιρόσκα φροντίζει πάνω από 15 αποικίες στην Κρήτη. Για κάθε νέα γάτα κανονίζει το συντομότερο ραντεβού για στείρωση.',
        'Παίρνει στο σπίτι της άρρωστες γάτες και ευάλωτα γατάκια, τα φροντίζει μέχρι να αναρρώσουν και ψάχνει οικογένειες για να τα υιοθετήσουν.',
      ],
      dora: [
        'Μια μέρα με την Ντόρα',
        'Σε ένα προάστιο της Αθήνας η Ντόρα νοικιάζει ένα διαμέρισμα για περίπου 50 γάτες. Τις ταΐζει, καθαρίζει και δίνει φάρμακα. Πολλές χρειάζονται ειδική τροφή και τακτικούς κτηνιατρικούς ελέγχους.',
        'Έξω την περιμένουν ακόμα περίπου 60 γάτες σε διάφορες αποικίες. Η Ντόρα αναλαμβάνει συχνά επιπλέον βάρδιες για τα έξοδα και περιθάλπει τραυματισμένες γάτες και γατάκια.',
      ],
    },
    quote: 'Θέλουμε να ξέρετε ποιον βοηθάτε και τι πετυχαίνει η στήριξή σας.',
    about: 'Περισσότερα για εμάς',
    veranda: 'Ένα κρεβατάκι για τον Bandito',
    bandito:
      'Ένα βράδυ ο Bandito ήρθε στην Πιρόσκα με πονόδοντο. Τον πήγε αμέσως στον κτηνίατρο, που χρειάστηκε να του βγάλει οκτώ δόντια. Μετά κουλουριάστηκε στο κρεβατάκι στη βεράντα της και απόλαυσε τα χάδια της.',
    story: 'Ο Pirate είναι πάλι καλά',
    recovery:
      'Όταν χειροτέρεψε η υγεία του Pirate, η Ντόρα τον πήγε σε πολλές κλινικές. Ένας κτηνίατρος βρήκε τελικά μια κύστη στο χειρουργημένο του μάτι. Μετά από νέα επέμβαση ο Pirate έγινε καλά.',
    closing: ['Ίσως εδώ ξεκινά', 'η δική σας ιστορία.'],
    invitation:
      'Μια γάτα στην Ελλάδα κι ένας φίλος μακριά. Με την αναδοχή γίνεσαι μέρος της καθημερινότητάς της.',
    empty:
      'Μπορείς να βοηθήσεις και χωρίς αναδοχή. Η δωρεά σου καλύπτει τροφή και επισκέψεις στον κτηνίατρο.',
  },
}
