import { letter } from './layout'
import { statementPdf } from '../supporters/statementPdf'
import type { Locale } from '../../i18n'

const copy = {
  de: {
    title: 'Spendenbescheinigung',
    corrected: 'Korrigierte Spendenbescheinigung',
    thanks:
      'Vielen Dank für deine Unterstützung! Im Anhang findest du deine Spendenbescheinigung als PDF.',
    replace: 'Bitte verwende diese korrigierte Bescheinigung anstelle der früheren Fassung.',
    name: 'Ausgestellt für',
    total: 'Bestätigte Beiträge nach Rückzahlungen',
    reference: 'Referenz',
    archive: 'Zu meinen Bescheinigungen',
    help: 'Rückfragen zur Bescheinigung',
  },
  en: {
    title: 'Donation certificate',
    corrected: 'Corrected donation certificate',
    thanks: 'Thank you for supporting the cats! Your donation certificate is attached as a PDF.',
    replace: 'Please use this corrected certificate in place of the previous version.',
    name: 'Issued to',
    total: 'Confirmed contributions after refunds',
    reference: 'Reference',
    archive: 'My certificates',
    help: 'Questions about your certificate',
  },
  el: {
    title: 'Βεβαίωση δωρεών',
    corrected: 'Διορθωμένη βεβαίωση δωρεών',
    thanks: 'Ευχαριστούμε για τη στήριξή σου! Θα βρεις τη βεβαίωση δωρεών συνημμένη σε μορφή PDF.',
    replace: 'Χρησιμοποίησε τη διορθωμένη βεβαίωση στη θέση της προηγούμενης.',
    name: 'Δικαιούχος',
    total: 'Επιβεβαιωμένες δωρεές μετά τις επιστροφές',
    reference: 'Αριθμός αναφοράς',
    archive: 'Οι βεβαιώσεις μου',
    help: 'Ερωτήσεις για τη βεβαίωση',
  },
}
export async function annualLetter(
  item: Parameters<typeof statementPdf>[0],
  locale: Locale,
  member: boolean,
  origin: string,
) {
  const t = copy[locale === 'de-CH' ? 'de' : locale]
  const root = new URL(origin).origin + '/' + locale
  const contact = { label: t.help, url: root + '/kontakt' }
  const result = letter({
    locale,
    subject: (item.corrected ? t.corrected : t.title) + ' ' + item.year,
    heading: locale.startsWith('de')
      ? (item.corrected ? 'Korrektur für ' : 'Deine Bescheinigung für ') + item.year
      : undefined,
    intro: t.thanks,
    facts: [
      [t.name, item.name],
      [t.total, 'CHF ' + (Number(item.amount) / 100).toFixed(2)],
      [t.reference, item.id],
    ],
    message: item.corrected ? t.replace : undefined,
    action: member ? { label: t.archive, url: root + '/mein-bereich/bescheinigungen' } : contact,
    contact: member ? contact : undefined,
  })
  return {
    ...result,
    attachments: [
      ...result.attachments,
      {
        filename: 'KatzenHerz-Spendenbescheinigung-' + item.year + '.pdf',
        contentType: 'application/pdf',
        content: Buffer.from(await statementPdf(item)),
      },
    ],
  }
}
