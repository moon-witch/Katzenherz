import { expect, test } from 'vitest'
import { locales } from '../../src/lib/i18n'
import { access } from '../../src/lib/account/access'
import { letter } from '../../src/lib/server/email/layout'
import { codeLetter, donorLetter, giftLetter } from '../../src/lib/server/email/templates'
import { noticeLetter, type Notice } from '../../src/lib/server/email/notices'
import { annualLetter } from '../../src/lib/server/email/annual'

const origin = 'https://example.test'
const date = new Date('2025-12-31T23:30:00Z')
const sample: Notice = {
  lang: 'de',
  purpose: 'receipt',
  target: crypto.randomUUID(),
  currency: 'EUR',
  method: 'TWINT',
  rappen: 1500,
  paid_amount: 2500,
  paid_at: date,
  renewalDue: date,
  due: date,
  campaign: null,
  animal: 'Nino',
  gift: false,
  guest: false,
}

test.each(locales)(
  'branded multipart content in %s keeps private details behind sign-in',
  (locale) => {
    const t = access[locale]
    for (const purpose of ['newcomer', 'returning', 'current', 'next'] as const) {
      const mail = codeLetter(locale, '012345', purpose)
      for (const part of [mail.html, mail.text]) {
        expect(part).toContain(t[purpose])
        expect(part).toContain(t.validity)
        expect(part).toContain(t.safe)
        expect(part).toContain('012345')
      }
      expect(mail.html).toContain('lang="' + locale + '"')
      expect(mail.html).not.toContain('href=')
      expect(mail.html).toContain('cid:' + mail.attachments[0].cid)
    }
    const donor = donorLetter(locale, origin)
    expect(donor.html).toContain(origin + '/' + locale + '/mein-bereich')
    expect(donor.html).toContain('14')
    const url = origin + '/' + locale + '/einladung/' + sample.target + '#secret'
    const gift = giftLetter(
      {
        locale,
        name: 'Nino',
        sender: 'Dana <script>',
        recipient: 'Lea',
        start: '2025-04-01',
        end: '2025-06-30',
        months: 3,
      },
      url,
    )
    expect(gift.html).toContain('href="' + url + '"')
    expect(gift.html).toContain('Dana &lt;script&gt;')
    expect(gift.text).toContain(url)
    for (const purpose of ['answer', 'update', 'receipt', 'renewal', 'failure'] as const) {
      const mail = noticeLetter({ ...sample, lang: locale, purpose }, origin, true)
      expect(mail.html).toContain(origin + '/' + locale + '/mein-bereich/')
      expect(mail.html).not.toContain('<script')
      if (purpose === 'answer' || purpose === 'update') {
        expect(mail.html).not.toContain('Nino')
        expect(mail.html).not.toContain('TWINT')
        expect(mail.html).toContain(
          (purpose === 'answer' ? 'antwort/' : 'nachrichten/') + sample.target,
        )
      } else {
        expect(mail.html).toContain('Nino')
        expect(mail.html).toContain('Europe/Zurich')
        expect(mail.text).toContain('TWINT · #' + sample.target.slice(-8))
        if (purpose === 'receipt') expect(mail.html).toContain('EUR 25.00')
        if (purpose === 'failure') expect(mail.html).toContain('14')
      }
    }
  },
)
test('receipt actions match the contribution and contact input stays text', () => {
  const one = { ...sample, animal: null, campaign: '<img onerror=alert()> & Futter' }
  const guest = noticeLetter({ ...one, guest: true }, origin, true)
  expect(guest.html).not.toContain('mein-bereich')
  expect(guest.html).toContain('&lt;img onerror=alert()&gt; &amp; Futter')
  expect(noticeLetter(one, origin, true).html).toContain('/zahlungen?period=all')
  expect(noticeLetter({ ...sample, gift: true }, origin, true).html).toContain(
    '/patenschaften#geschenke',
  )
  const mail = letter({ locale: 'de', subject: 'Kontakt', message: 'Hi\n<a href="fake">click</a>' })
  expect(mail.html).toContain('Hi<br>&lt;a')
  expect(mail.html).not.toContain('href="fake"')
  expect(() =>
    letter({ locale: 'de', subject: 'X', action: { label: 'Y', url: 'javascript:void(0)' } }),
  ).toThrow()
})
test('approved annual statements include a PDF and guests need no account', async () => {
  const data = {
    id: crypto.randomUUID(),
    issued: '10.01.2026',
    year: 2025,
    amount: '15000',
    corrected: true,
    name: 'Mira & Sam',
  }
  const mail = await annualLetter(data, 'de-CH', false, origin)
  expect(mail.subject).toContain('Korrigierte Spendenbescheinigung 2025')
  expect(mail.html).toContain('Mira &amp; Sam')
  expect(mail.html).toContain('CHF 150.00')
  expect(mail.html).not.toContain('mein-bereich')
  const pdf = mail.attachments.find((a) => a.contentType === 'application/pdf')
  expect(pdf?.content.subarray(0, 5).toString()).toBe('%PDF-')
  expect(pdf?.filename).toContain('2025.pdf')
  expect((await annualLetter(data, 'en', true, origin)).html).toContain(
    '/en/mein-bereich/bescheinigungen',
  )
})
