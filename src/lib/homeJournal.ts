// Adapted from the public Jaron update on https://www.katzenherz.ch/kreta
// (3c41474a), Piroska with a tabby (b82551e5) and Dora's clinic visit with Aizac
// (49885fe6) on https://www.katzenherz.ch/elefsiaathen.
const de = {
  identity: 'Schweizer Tierschutzverein · Griechenland',
  reassurance: 'Kostenloser Account. Beim Anmelden wird nichts abgebucht.',
  hide: 'Katze ausblenden',
  show: 'Katze einblenden',
  from: 'Post aus',
  place: 'Griechenland',
  example: 'Aus dem Tagebuch von KatzenHerz',
  note: 'Bei Piroska fanden Jaron und Nyra eine neue Freundin, Pepa. Und dann kam die schönste Nachricht. Die beiden durften zusammen in ihr neues Zuhause ziehen!',
  promise:
    'Als Patin oder Pate bekommst du Fotos und persönliche Nachrichten über deine Katze in deinem Mitgliederbereich.',
  piroska: 'Piroska mit einer getigerten Katze',
  dora: 'Dora mit Aizac',
  other: 'Andere Katzen kennenlernen',
  together: (name: string) =>
    `Schon ab CHF 15 im Monat hilfst du, ${name} zu versorgen. Mit jedem Foto und jeder Nachricht bist du ein kleines Stück näher dabei.`,
  winter:
    'Wenn die Nächte kalt und nass werden, brauchen die Katzen einen trockenen Platz. Mit deiner Spende hilfst du uns, wetterfeste Schlafplätze zu schaffen.',
  reached: 'Ziel erreicht. Vielen Dank!',
}
export const journal = {
  de,
  'de-CH': de,
  en: {
    identity: 'Swiss animal welfare association · Greece',
    reassurance: 'Your account is free. No charge when you sign up.',
    hide: 'Hide the cat',
    show: 'Show the cat',
    from: 'Post from',
    place: 'Greece',
    example: 'From the KatzenHerz diary',
    note: 'Jaron and Nyra made a new friend at Piroska’s, a little cat called Pepa. Then came the best news. Jaron and Nyra were adopted together!',
    promise:
      'As a sponsor, you’ll find photos and personal updates about your cat in your account.',
    piroska: 'Piroska with a tabby cat',
    dora: 'Dora with Aizac',
    other: 'Meet the other cats',
    together: (name: string) =>
      `You can help care for ${name} from CHF 15 a month. Every photo and message brings you a little closer.`,
    winter:
      'On cold, wet nights, the cats need somewhere dry to sleep. Your gift helps provide weatherproof shelters.',
    reached: 'Goal reached. Thank you!',
  },
  el: {
    identity: 'Ελβετικό φιλοζωικό σωματείο · Ελλάδα',
    reassurance: 'Δωρεάν λογαριασμός. Καμία χρέωση κατά την εγγραφή.',
    hide: 'Απόκρυψη γάτας',
    show: 'Εμφάνιση γάτας',
    from: 'Γράμμα από την',
    place: 'Ελλάδα',
    example: 'Από το ημερολόγιο του KatzenHerz',
    note: 'Στο σπίτι της Πιρόσκα ο Jaron και η Nyra έκαναν μια νέα φίλη, την Pepa. Και μετά ήρθαν τα πιο όμορφα νέα. Ο Jaron και η Nyra υιοθετήθηκαν μαζί!',
    promise:
      'Με την αναδοχή θα λαμβάνεις φωτογραφίες και προσωπικά νέα για τη γάτα σου στον λογαριασμό σου.',
    piroska: 'Η Πιρόσκα με μια τιγρέ γάτα',
    dora: 'Η Ντόρα με τον Aizac',
    other: 'Γνώρισε τις άλλες γάτες',
    together: (name: string) =>
      `Από 15 CHF τον μήνα βοηθάς στη φροντίδα της γάτας ${name}. Κάθε φωτογραφία και μήνυμα σας φέρνει λίγο πιο κοντά.`,
    winter:
      'Τις κρύες και βροχερές νύχτες οι γάτες χρειάζονται ένα στεγνό μέρος για ύπνο. Η δωρεά σου προσφέρει καταφύγια που αντέχουν στην κακοκαιρία.',
    reached: 'Πετύχαμε τον στόχο. Ευχαριστούμε!',
  },
}
