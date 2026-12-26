import type { Locale } from './i18n'
export const minimum = 1500
export const recognition = 5000
export const maxRappen = 2147483647
export function donationAmount(input: string) {
  if (!/^\d{1,8}([.,]\d{1,2})?$/.test(input)) return null
  const [whole, fraction = ''] = input.split(/[.,]/)
  const amount = Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
  return amount > 0 && amount <= maxRappen ? amount : null
}
export const levels = [minimum, 2500, recognition]
const displayPattern = /^\p{L}[\p{L}\p{M} '’.-]{0,47}$/u
export const validName = (s: string) => displayPattern.test(s.trim()) && !/\.\p{L}{2}/u.test(s)
const de = {
  title: 'Wie viel möchtest du monatlich beitragen?',
  custom: 'Wunschbetrag',
  minimum: 'Ab CHF 15 · bis zu zwei Nachkommastellen',
  tiers: [
    ['Ein voller Napf', 'Du hilfst, die Katzen jeden Tag zu füttern und liebevoll zu versorgen.'],
    [
      'Schutz und Vorsorge',
      'Du hilfst, Impfungen und Flohschutz zu bezahlen. Gemeinsam legen wir auch Geld für medizinische Notfälle zurück.',
    ],
    [
      'Eine Chance auf Heilung',
      'Du machst auch aufwendige Behandlungen und Operationen möglich, die wir uns sonst kaum leisten könnten.',
    ],
  ],
  equal: 'Bei jedem Betrag bekommst du dieselben persönlichen Updates.',
  optional: 'Dein Name auf dem Katzenprofil · freiwillig',
  consent: 'Ja, ich möchte mit diesem Namen öffentlich auf dem Katzenprofil erscheinen.',
  explain:
    'Ab CHF 50 im Monat danken wir dir auf Wunsch mit deinem Vornamen oder Spitznamen. Den genauen Betrag zeigen wir nie. Dein Name bleibt auch nach einer Kündigung oder Reduktion sichtbar. Du kannst ihn im Mitgliederbereich jederzeit ändern oder entfernen.',
  display: 'Vorname oder Spitzname',
  thanks: 'Von Herzen danke',
  preview: 'So erscheint dein Name',
  invalid: 'Bitte verwende einen Namen mit höchstens 48 Zeichen, ohne Links oder Kontaktdaten.',
  edit: 'Monatsbeitrag ändern',
  save: 'Änderung bestätigen',
  next: 'Ab der nächsten Zahlung',
  impact: 'Was bewirkt mein Monatsbeitrag?',
  saved: 'Änderung gespeichert.',
  error: 'Bitte prüfe deine Angaben und lade bei Bedarf die Seite neu.',
  public: 'Öffentlicher Dank',
  remove: 'Namen entfernen',
  pending: 'Sichtbar nach der ersten bestätigten Monatszahlung ab CHF 50.',
  change: 'Namen bearbeiten',
  manage: 'Patenschaft verwalten',
}
const en: typeof de = {
  title: 'How much would you like to give each month?',
  custom: 'Other amount',
  minimum: 'From CHF 15 · up to two decimal places',
  tiers: [
    ['A full bowl', 'You help feed the cats and give them loving care every day.'],
    [
      'Protection and prevention',
      'You also help pay for vaccinations and flea treatments and build a reserve for medical emergencies.',
    ],
    [
      'A chance to heal',
      'You help make complex treatment and surgery possible when the cost would otherwise be out of reach.',
    ],
  ],
  equal: 'You get the same personal updates at every amount.',
  optional: 'Your name on the cat’s profile · optional',
  consent: 'Yes, I want this name to appear publicly on the cat’s profile.',
  explain:
    'From CHF 50 a month we can thank you by name. We keep your exact contribution private. Your name stays visible even if you reduce or cancel your sponsorship. Edit or remove it anytime in your members’ area.',
  display: 'First name or nickname',
  thanks: 'A heartfelt thank you',
  preview: 'Name preview',
  invalid: 'Use up to 48 characters without links or contact details.',
  edit: 'Change monthly amount',
  save: 'Confirm change',
  next: 'From your next payment',
  impact: 'How does my monthly gift help?',
  saved: 'Change saved.',
  error: 'Check your details and reload if necessary.',
  public: 'Public thank-you',
  remove: 'Remove name',
  pending: 'Visible after the first confirmed monthly payment of CHF 50 or more.',
  change: 'Edit name',
  manage: 'Manage sponsorship',
}
const el: typeof de = {
  title: 'Πόσα θέλεις να προσφέρεις κάθε μήνα;',
  custom: 'Άλλο ποσό',
  minimum: 'Από 15 CHF · έως δύο δεκαδικά ψηφία',
  tiers: [
    ['Ένα γεμάτο μπολ', 'Βοηθάς να έχουν οι γάτες κάθε μέρα φαγητό και φροντίδα.'],
    [
      'Προστασία και πρόληψη',
      'Βοηθάς επίσης με τα εμβόλια, την προστασία από ψύλλους και το αποθεματικό για επείγοντα περιστατικά.',
    ],
    [
      'Μια ευκαιρία για θεραπεία',
      'Χάρη στη βοήθειά σου καλύπτουμε θεραπείες και επεμβάσεις που διαφορετικά θα ήταν απρόσιτες.',
    ],
  ],
  equal: 'Λαμβάνεις τις ίδιες προσωπικές ενημερώσεις σε κάθε ποσό.',
  optional: 'Το όνομά σου στο προφίλ της γάτας · προαιρετικά',
  consent: 'Ναι, θέλω να εμφανίζεται δημόσια αυτό το όνομα στο προφίλ της γάτας.',
  explain:
    'Από 50 CHF τον μήνα μπορείς να προσθέσεις το όνομά σου. Παραμένει ορατό ακόμη και αν μειώσεις ή διακόψεις τη συνεισφορά σου. Μπορείς να το αλλάξεις ή να το αφαιρέσεις όποτε θέλεις στον χώρο μελών.',
  display: 'Μικρό όνομα ή ψευδώνυμο',
  thanks: 'Ευχαριστούμε από καρδιάς',
  preview: 'Προεπισκόπηση',
  invalid: 'Έως 48 χαρακτήρες χωρίς συνδέσμους ή στοιχεία επικοινωνίας.',
  edit: 'Αλλαγή μηνιαίου ποσού',
  save: 'Επιβεβαίωση αλλαγής',
  next: 'Από την επόμενη πληρωμή',
  impact: 'Τι προσφέρει η μηνιαία συνεισφορά μου;',
  saved: 'Η αλλαγή αποθηκεύτηκε.',
  error: 'Έλεγξε τα στοιχεία σου και ανανέωσε τη σελίδα.',
  public: 'Δημόσιες ευχαριστίες',
  remove: 'Αφαίρεση ονόματος',
  pending: 'Ορατό μετά την πρώτη επιβεβαιωμένη μηνιαία πληρωμή τουλάχιστον 50 CHF.',
  change: 'Αλλαγή ονόματος',
  manage: 'Διαχείριση αναδοχής',
}
export const contributionsCopy: Record<Locale, typeof de> = { de, 'de-CH': de, en, el }
