import type { Locale } from './i18n'
const de = {
  opening:
    'Wenn an einer Futterstelle eine vertraute Nase fehlt, lässt uns das keine Ruhe. Ist die Katze krank? Braucht sie Hilfe? Genau da beginnt für uns KatzenHerz.',
  places: ['Schweiz', 'Chania · Kreta', 'Peristeri · Athen'],
  note: 'Post aus der Schweiz',
  people: [
    'Eine Nachricht aus Griechenland erreicht Pascale. Was braucht die Katze, und wie können wir helfen? Pascale organisiert Spendenaktionen, betreut Patenschaften und ist für dich da, wenn du Fragen hast.',
    'Piroska kennt die Katzen an ihren Futterstellen. Rund 200 versorgt sie jeden Tag. Muss eine zum Tierarzt, nimmt sie sie auf dem Fahrrad mit. Für so manches kleine Findelkind wird ihre Wohnung zur ersten sicheren Bleibe.',
    'Vor und nach ihrer Schicht geht Dora in die Wohnung, die sie für ihre Katzen gemietet hat. Dort verteilt sie Futter und Medikamente. Für manche ist es ein Ort zum Gesundwerden, für andere ein Zuhause fürs Leben.',
  ],
  close: 'Und wo kommst du ins Spiel?',
  thanks:
    'Wenn du eine Katze begleitest oder einen Tierarztbesuch mitfinanzierst, gehörst auch du zu dieser Geschichte.',
}
export const team: Record<Locale, typeof de> = {
  de,
  'de-CH': de,
  en: {
    opening:
      'When a familiar face is missing at feeding time, we worry. Is the cat ill? Does she need help? That’s where KatzenHerz begins for us.',
    places: ['Switzerland', 'Chania · Crete', 'Peristeri · Athens'],
    note: 'Post from Switzerland',
    people: [
      'What does this cat need, and how can we help? When news arrives from Greece, Pascale organises appeals, looks after sponsorships and answers your questions.',
      'Piroska knows the cats at her feeding stations. She feeds around 200 every day, takes sick cats to the vet by bicycle and gives kittens a safe place at home.',
      'Before and after her shift, Dora visits the flat she rents for the cats, bringing food and medicine. For some it’s a place to recover. For others, it’s home for life.',
    ],
    close: 'Where do you come in?',
    thanks:
      'When you sponsor a cat or help pay for a vet visit, you become part of this story too.',
  },
  el: {
    opening:
      'Όταν λείπει μια γνώριμη μουσούδα την ώρα του φαγητού, ανησυχούμε. Είναι άρρωστη η γάτα; Χρειάζεται βοήθεια; Έτσι ξεκινά για εμάς το KatzenHerz.',
    places: ['Ελβετία', 'Χανιά · Κρήτη', 'Περιστέρι · Αθήνα'],
    note: 'Γράμμα από την Ελβετία',
    people: [
      'Τι χρειάζεται η γάτα και πώς μπορούμε να βοηθήσουμε; Η Πασκάλ οργανώνει δράσεις, φροντίζει τις αναδοχές και απαντά στις ερωτήσεις σου.',
      'Η Πιρόσκα ταΐζει καθημερινά περίπου 200 γάτες. Με το ποδήλατο τις πηγαίνει στον κτηνίατρο και στο σπίτι της φιλοξενεί μικρά γατάκια.',
      'Πριν και μετά τη βάρδια της, η Ντόρα πηγαίνει τροφή και φάρμακα στο διαμέρισμα που νοικιάζει για τις γάτες. Κάποιες μένουν ώσπου να αναρρώσουν, άλλες για πάντα.',
    ],
    close: 'Και εσύ;',
    thanks:
      'Με μια αναδοχή ή μια μικρή συνεισφορά για τον κτηνίατρο γίνεσαι κι εσύ μέρος της ιστορίας μας.',
  },
}
