import { access } from '../../account/access'
import { directCopy, invitation } from '../../direct'
import { gifts } from '../../donations/gifts'
import { messages, type Locale } from '../../i18n'
import { letter } from './layout'

export function codeLetter(
  locale: Locale,
  otp: string,
  purpose: 'newcomer' | 'returning' | 'current' | 'next',
) {
  const t = access[locale]
  const signIn = purpose === 'newcomer' || purpose === 'returning'
  const subject = signIn ? messages[locale].code : t.change
  const prompt = {
    de: 'Gib diesen Code im geöffneten Fenster von KatzenHerz ein.',
    en: 'Enter this code in the KatzenHerz window you have open.',
    el: 'Πληκτρολόγησε αυτόν τον κωδικό στο ανοιχτό παράθυρο του KatzenHerz.',
  }[locale === 'de-CH' ? 'de' : locale]
  return letter({
    locale,
    subject,
    heading: t[purpose],
    intro: purpose === 'newcomer' ? t.createAccount : prompt,
    code: otp,
    message: t.validity,
    note: t.safe,
  })
}

export function donorLetter(locale: Locale, origin: string) {
  const t = directCopy(locale)
  const preview = invitation(locale, origin)
  const mail = letter({
    locale,
    subject: preview.subject,
    heading:
      locale === 'en'
        ? 'An invitation from Pascale'
        : locale === 'el'
          ? 'Πρόσκληση από την Πασκάλ'
          : 'Eine Einladung von Pascale',
    intro: t.welcome,
    message: t.instructions,
    action: { label: t.accept, url: origin + '/' + locale + '/mein-bereich' },
    note: t.unchanged,
    contact: { label: t.contact, url: origin + '/' + locale + '/kontakt' },
    signature: 'Pascale · KatzenHerz',
  })
  return { ...mail, text: preview.text }
}

export function giftLetter(
  gift: {
    locale: Locale
    sender: string
    recipient: string
    name: string | null
    start: string
    end: string
    months: number
  },
  url: string,
) {
  const { locale, sender, recipient, name } = gift
  const t = gifts[locale]
  const words = {
    de: {
      period: 'Zeitraum',
      subject: 'Deine Geschenkpatenschaft',
      intro: `Liebe Grüsse von ${sender}! Für dich, ${recipient}, beginnt eine besondere Patenschaft${name ? ' für ' + name : ''}.`,
      body: 'Öffne deine Karte und melde dich an, um das Geschenk anzunehmen. Danach findest du Fotos und Neuigkeiten in deinem Mitgliederbereich.',
      button: 'Geschenkkarte öffnen',
      note: 'Die Patenschaft ist bereits bezahlt und endet automatisch. Behalte den Link für dich. Wer ihn hat, kann das Geschenk einlösen.',
    },
    en: {
      period: 'Dates',
      subject: 'Your gift sponsorship',
      intro: `${recipient}, ${sender} has given you a sponsorship${name ? ' for ' + name : ''}!`,
      body: 'Open your card and sign in to accept your gift. You’ll find photos and news in your account.',
      button: 'Open my gift card',
      note: 'Your sponsorship is prepaid and ends automatically. Keep this link private. Anyone with it can claim your gift.',
    },
    el: {
      period: 'Διάρκεια αναδοχής',
      subject: 'Η αναδοχή σου',
      intro: `${recipient}, έχεις ένα δώρο αναδοχής από ${sender}${name ? ' για ' + name : ''}!`,
      body: 'Άνοιξε την κάρτα σου και συνδέσου για να δεχτείς το δώρο. Στον λογαριασμό σου θα βρεις φωτογραφίες και νέα.',
      button: 'Άνοιξε την κάρτα σου',
      note: 'Η αναδοχή είναι προπληρωμένη και λήγει αυτόματα. Κράτησε τον σύνδεσμο ιδιωτικό. Όποιος τον έχει μπορεί να δεχτεί το δώρο.',
    },
  }[locale === 'de-CH' ? 'de' : locale]
  const date = (day: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(
      new Date(day + 'T00:00:00Z'),
    )
  return letter({
    locale,
    subject: words.subject,
    heading: t.title,
    intro: words.intro,
    facts: [
      [t.term, gift.months + ' ' + t.months],
      [words.period, date(gift.start) + ' – ' + date(gift.end)],
    ],
    message: words.body,
    action: { label: words.button, url },
    note: words.note,
  })
}
