import type { Locale } from '../i18n'
export const designs = ['formal', 'cute', 'playful'] as const
export type Design = (typeof designs)[number]
export const defaultDesign: Design = 'cute'
const de = {
  design: 'Stil der Urkunde',
  styles: { formal: 'Elegant', cute: 'Herzig', playful: 'Verspielt' },
  thanks:
    'Danke, dass du uns hilfst, jeden Tag die Näpfe zu füllen und für unsere Katzen da zu sein.',
  team: 'Dein KatzenHerz-Team',
  search: 'Name oder Ort suchen',
  empty: 'Keine Katze gefunden. Versuche einen anderen Namen oder Ort.',
  retry: 'Der Download hat nicht geklappt. Bitte versuche es erneut oder nutze die Druckfunktion.',
  title: 'Ein Geschenk mit Herz',
  give: 'Patenschaft schenken',
  mine: 'Meine Geschenke',
  once: 'Einmalige Vorauszahlung · Keine Verlängerung',
  cat: 'Für welche Katze?',
  term: 'Laufzeit',
  months: 'Monate',
  start: 'Beginn',
  from: 'Von',
  to: 'Für',
  message: 'Deine Nachricht',
  share: 'Selbst teilen · Wer den Link hat, kann das Geschenk einlösen.',
  scheduled: 'Per E-Mail am Starttag',
  download: 'Karte herunterladen',
  link: 'Einladungslink',
  replace: 'Einladung ersetzen',
  confirm: 'Alten Link ungültig machen',
  redeem: 'Geschenk annehmen',
  claimed: 'Eingelöst',
  expired: 'Abgelaufen',
  invalid: 'Diese Einladung ist nicht verfügbar.',
  notice:
    'Der Zeitraum bleibt fest. Du übernimmst keine Zahlungen. Wenn du das Geschenk annimmst, kannst du ab dem Starttag private Beiträge lesen.',
  open: 'Einladung öffnen',
  queued: 'Geplant',
  accepted: 'An Mailserver übergeben',
  uncertain: 'Zustellung prüfen',
  suppressed: 'Versand gestoppt',
  personal: 'Selbst teilen',
  sending: 'Wird gesendet',
  pending: 'Ausstehend',
  print: 'Drucken / PDF',
  received: 'Geschenkpatenschaft',
  wrong: 'Bitte mit der eingeladenen E-Mail-Adresse anmelden.',
}
const en: typeof de = {
  design: 'Certificate style',
  styles: { formal: 'Elegant', cute: 'Sweet', playful: 'Playful' },
  thanks: 'Thank you for helping us fill food bowls and care for our cats every day.',
  team: 'The KatzenHerz team',
  search: 'Search by name or location',
  empty: 'No cats found. Try another name or location.',
  retry: 'Download failed. Please try again or use the print option.',
  title: 'A gift from the heart',
  give: 'Give a sponsorship',
  mine: 'My gifts',
  once: 'One upfront payment · No renewal',
  cat: 'Which cat?',
  term: 'Term',
  months: 'months',
  start: 'Start date',
  from: 'From',
  to: 'For',
  message: 'Your message',
  share: 'Share it yourself · Anyone with the link can claim this gift.',
  scheduled: 'Email on the start date',
  download: 'Download card',
  link: 'Invitation link',
  replace: 'Replace invitation',
  confirm: 'Invalidate the previous link',
  redeem: 'Accept gift',
  claimed: 'Claimed',
  expired: 'Expired',
  invalid: 'This invitation is unavailable.',
  notice:
    'The dates are fixed. You pay nothing. Once you accept the gift, you can read private updates from the start date.',
  open: 'Open invitation',
  queued: 'Scheduled',
  accepted: 'Accepted by mail server',
  uncertain: 'Check delivery',
  suppressed: 'Delivery stopped',
  personal: 'Share yourself',
  sending: 'Sending',
  pending: 'Pending',
  print: 'Print / PDF',
  received: 'Gift sponsorship',
  wrong: 'Sign in with the invited email address.',
}
const el: typeof de = {
  design: 'Σχέδιο κάρτας',
  styles: { formal: 'Κλασικό', cute: 'Τρυφερό', playful: 'Παιχνιδιάρικο' },
  thanks:
    'Ευχαριστούμε που μας βοηθάς να γεμίζουμε τα μπολάκια και να φροντίζουμε τις γάτες μας κάθε μέρα.',
  team: 'Η ομάδα του KatzenHerz',
  search: 'Αναζήτηση με όνομα ή περιοχή',
  empty: 'Δεν βρέθηκε γάτα. Δοκίμασε άλλο όνομα ή περιοχή.',
  retry: 'Η λήψη απέτυχε. Δοκίμασε ξανά ή επίλεξε εκτύπωση.',
  title: 'Ένα δώρο καρδιάς',
  give: 'Χάρισε μια αναδοχή',
  mine: 'Τα δώρα μου',
  once: 'Εφάπαξ πληρωμή · Χωρίς ανανέωση',
  cat: 'Για ποια γάτα;',
  term: 'Διάρκεια',
  months: 'μήνες',
  start: 'Έναρξη',
  from: 'Από',
  to: 'Για',
  message: 'Το μήνυμά σου',
  share: 'Κοινοποίηση από εσένα · Όποιος έχει τον σύνδεσμο μπορεί να αποδεχτεί το δώρο.',
  scheduled: 'Email την ημέρα έναρξης',
  download: 'Λήψη κάρτας',
  link: 'Σύνδεσμος πρόσκλησης',
  replace: 'Νέα πρόσκληση',
  confirm: 'Ακύρωση προηγούμενου συνδέσμου',
  redeem: 'Αποδοχή δώρου',
  claimed: 'Εξαργυρώθηκε',
  expired: 'Έληξε',
  invalid: 'Η πρόσκληση δεν είναι διαθέσιμη.',
  notice:
    'Η διάρκεια είναι σταθερή. Δεν πληρώνεις τίποτα. Αφού αποδεχτείς το δώρο, μπορείς να διαβάζεις ιδιωτικές ενημερώσεις από την ημερομηνία έναρξης.',
  open: 'Άνοιγμα πρόσκλησης',
  queued: 'Προγραμματίστηκε',
  accepted: 'Παραδόθηκε στον διακομιστή',
  uncertain: 'Έλεγχος αποστολής',
  suppressed: 'Ακύρωση αποστολής',
  personal: 'Προσωπική κοινοποίηση',
  sending: 'Αποστολή',
  pending: 'Σε αναμονή',
  print: 'Εκτύπωση / PDF',
  received: 'Αναδοχή ως δώρο',
  wrong: 'Συνδέσου με το email της πρόσκλησης.',
}
export const gifts: Record<Locale, typeof de> = { de, 'de-CH': de, en, el }
export type Card = {
  design: Design
  name: string | null
  photo: string | null
  sender: string
  recipient: string
  message: string
  start: string
  months: number
}
export function dates(locale: Locale, start: string, months: number) {
  if (!start) return ''
  const from = new Date(start + 'T00:00:00Z')
  if (!Number.isFinite(from.getTime())) return ''
  const month = from.getUTCMonth() + months,
    year = from.getUTCFullYear()
  const day = Math.min(from.getUTCDate(), new Date(Date.UTC(year, month + 1, 0)).getUTCDate())
  const last = new Date(Date.UTC(year, month, day - 1))
  const fmt = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' })
  return fmt.format(from) + ' – ' + fmt.format(last)
}

// Gift offers have their own price schedule. A paid order retains its quoted price.
export const giftPrices = { 3: 4500, 6: 9000, 12: 18000 } as const
export function giftPrice(months: number) {
  return Object.hasOwn(giftPrices, months) ? giftPrices[months as keyof typeof giftPrices] : 0
}
