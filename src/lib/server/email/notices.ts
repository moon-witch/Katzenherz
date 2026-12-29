import { impact } from '../../impact'
import { gifts } from '../../donations/gifts'
import { letter } from './layout'
import type { Locale } from '../../i18n'
export type Notice = {
  purpose: 'answer' | 'update' | 'receipt' | 'renewal' | 'failure'
  lang: Locale
  target: string
  currency: string
  paid_amount: number | null
  paid_at: Date | null
  renewalDue: Date | null
  due: Date | null
  method: string
  rappen: number
  animal: string | null
  campaign: string | null
  gift: boolean
  guest: boolean
}
const copy = {
  de: {
    answer: 'Neue Antwort im persönlichen Bereich',
    update: 'Neue Nachricht im persönlichen Bereich',
    reply:
      'Das Team hat dir auf deine Frage geantwortet. Melde dich an, um die Antwort zu lesen und das Gespräch fortzusetzen.',
    news: 'Es gibt Neuigkeiten von deiner Patenkatze! Wir haben eine Nachricht für dich in deinem Mitgliederbereich hinterlegt.',
    read: 'Nachricht lesen',
    open: 'Antwort lesen',
    settings: 'E-Mail-Einstellungen',
    receipt: 'Zahlung bestätigt',
    thanks: 'Danke für deine Hilfe!',
    paid: 'Deine Zahlung ist angekommen. Mit deiner Hilfe können wir die Katzen in Griechenland versorgen.',
    annual: 'Deine Spendenbescheinigung schicken wir dir nach Jahresende separat per E-Mail.',
    renewal: 'Nächste monatliche Zahlung',
    renew:
      'Dein nächster Monatsbeitrag steht an. Wenn alles stimmt, brauchst du nichts zu tun. Deine Patenschaft und die Zahlungsdetails findest du im Mitgliederbereich.',
    failure: 'Zahlung prüfen',
    late: 'Dein Monatsbeitrag ist noch offen. Bitte prüfe die Zahlung in deinem Mitgliederbereich. Bleibt sie offen, endet deine Patenschaft automatisch in 14 Tagen. Du erhältst keine weitere Zahlungserinnerung.',
    amount: 'Betrag',
    purpose: 'Deine Unterstützung',
    date: 'Zahlungsdatum',
    due: 'Fällig am',
    ref: 'Zahlungsart und Referenz',
    gift: 'Geschenkpatenschaft',
    monthly: 'Patenschaft',
    donation: 'Vereinsspende',
    payments: 'Zahlungen ansehen',
    check: 'Zahlung prüfen',
    contact: 'KatzenHerz kontaktieren',
    simulation: 'Lokale Simulation · Kein echtes Geld',
  },
  en: {
    answer: 'New reply in your account',
    update: 'New message in your account',
    reply:
      'Our team has answered your question. Sign in to read the reply and continue the conversation.',
    news: 'There’s news about your sponsored cat! A message is waiting for you in your account.',
    read: 'Read message',
    open: 'Read reply',
    settings: 'Email preferences',
    receipt: 'Payment confirmed',
    thanks: 'Thank you for caring for the cats!',
    paid: 'We’ve received your payment. Your support helps us care for cats in Greece.',
    annual: 'We’ll email your annual donation certificate separately after the end of the year.',
    renewal: 'Upcoming monthly payment',
    renew:
      'Your next monthly contribution is coming up. If everything looks right, no action is needed. You can review your sponsorship and payments in your account.',
    failure: 'Check your payment',
    late: 'Your monthly payment is overdue. Please check the payment in your account. If it remains unpaid, your sponsorship will end automatically in 14 days. This is the only overdue reminder.',
    amount: 'Amount',
    purpose: 'Your support',
    date: 'Payment date',
    due: 'Due on',
    ref: 'Payment method and reference',
    gift: 'Gift sponsorship',
    monthly: 'Sponsorship',
    donation: 'Donation to KatzenHerz',
    payments: 'View payments',
    check: 'Check payment',
    contact: 'Contact KatzenHerz',
    simulation: 'Local simulation · No real payment',
  },
  el: {
    answer: 'Νέα απάντηση στον λογαριασμό σας',
    update: 'Νέο μήνυμα στον λογαριασμό σας',
    reply:
      'Η ομάδα μας απάντησε στην ερώτησή σου. Συνδέσου για να διαβάσεις την απάντηση και να συνεχίσεις τη συζήτηση.',
    news: 'Έχουμε νέα για τη γάτα που στηρίζεις! Θα βρεις το μήνυμα στον λογαριασμό σου.',
    read: 'Διάβασε το μήνυμα',
    open: 'Διάβασε την απάντηση',
    settings: 'Ρυθμίσεις email',
    receipt: 'Επιβεβαίωση πληρωμής',
    thanks: 'Σε ευχαριστούμε που στηρίζεις τις γάτες!',
    paid: 'Λάβαμε την πληρωμή σου. Η στήριξή σου μας βοηθά να φροντίζουμε τις γάτες στην Ελλάδα.',
    annual: 'Θα λάβεις την ετήσια βεβαίωση δωρεών χωριστά με email μετά το τέλος του έτους.',
    renewal: 'Επόμενη μηνιαία πληρωμή',
    renew:
      'Πλησιάζει η επόμενη μηνιαία πληρωμή σου. Αν όλα είναι σωστά, δεν χρειάζεται να κάνεις κάτι. Μπορείς να ελέγξεις τις πληρωμές στον λογαριασμό σου.',
    failure: 'Ελέγξτε την πληρωμή σας',
    late: 'Η μηνιαία πληρωμή σου εκκρεμεί. Έλεγξέ τη στον λογαριασμό σου. Αν δεν πληρωθεί, η αναδοχή θα λήξει αυτόματα σε 14 ημέρες. Αυτή είναι η μοναδική υπενθύμιση.',
    amount: 'Ποσό',
    purpose: 'Η στήριξή σου',
    date: 'Ημερομηνία πληρωμής',
    due: 'Προθεσμία πληρωμής',
    ref: 'Τρόπος πληρωμής και αναφορά',
    gift: 'Δώρο αναδοχής',
    monthly: 'Αναδοχή',
    donation: 'Δωρεά στο KatzenHerz',
    payments: 'Προβολή πληρωμών',
    check: 'Έλεγχος πληρωμής',
    contact: 'Επικοινωνία με το KatzenHerz',
    simulation: 'Τοπική προσομοίωση · Χωρίς πραγματική χρέωση',
  },
}
export function noticeLetter(n: Notice, origin: string, production: boolean) {
  const { lang: locale, purpose } = n
  const t = copy[locale === 'de-CH' ? 'de' : locale]
  const subject = t[purpose]
  const root = new URL(origin).origin + '/' + locale
  const account = root + '/mein-bereich/'
  if (purpose === 'answer' || purpose === 'update') {
    const reply = purpose === 'answer'
    const url = account + (reply ? 'antwort/' : 'nachrichten/') + n.target
    const mail = letter({
      locale,
      subject,
      intro: reply ? t.reply : t.news,
      action: { label: reply ? t.open : t.read, url },
      contact: { label: t.settings, url: account + 'konto?notifications=1' },
    })
    // The reply notification intentionally contains no conversation data.
    return reply ? { ...mail, text: 'KatzenHerz · ' + subject + '\n' + url } : mail
  }
  const receipt = purpose === 'receipt'
  const total = receipt ? n.paid_amount : n.rappen
  const when = receipt ? n.paid_at : purpose === 'failure' ? n.due : n.renewalDue
  const facts: [string, string][] = []
  if (total)
    facts.push([
      t.amount,
      receipt
        ? n.currency + ' ' + (total / 100).toFixed(2)
        : new Intl.NumberFormat(locale, {
            style: 'currency',
            currency: n.currency,
            currencyDisplay: 'code',
          }).format(total / 100),
    ])
  facts.push([
    t.purpose,
    n.campaign ?? (n.animal ? (n.gift ? t.gift : t.monthly) + ' · ' + n.animal : t.donation),
  ])
  if (when)
    facts.push([
      receipt ? t.date : t.due,
      new Intl.DateTimeFormat(locale, {
        dateStyle: 'long',
        timeStyle: 'short',
        timeZone: 'Europe/Zurich',
      }).format(new Date(when)) + ' (Europe/Zurich)',
    ])
  facts.push([t.ref, n.method + ' · #' + n.target.slice(-8)])
  const contact = { label: t.contact, url: root + '/kontakt' }
  return letter({
    locale,
    subject,
    heading: receipt ? t.thanks : subject,
    intro: receipt ? t.paid : purpose === 'failure' ? t.late : t.renew,
    facts,
    message: production ? undefined : t.simulation,
    action: n.guest
      ? contact
      : receipt && n.gift
        ? { label: gifts[locale].mine, url: account + 'patenschaften#geschenke' }
        : receipt && !n.animal
          ? { label: impact[locale].link, url: account + 'zahlungen?period=all' }
          : { label: purpose === 'failure' ? t.check : t.payments, url: account + 'zahlungen' },
    note: receipt ? t.annual : undefined,
    contact: n.guest ? undefined : contact,
  })
}
