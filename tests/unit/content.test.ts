import { expect, test } from 'vitest'
import { association } from '../../src/lib/association'
import { album } from '../../src/lib/album'
import { homeCopy } from '../../src/lib/homeCopy'
import { journal } from '../../src/lib/homeJournal'
import { mission } from '../../src/lib/mission'
import { minimum, recognition } from '../../src/lib/contribution'
import { helpFaq, importedHelpAnswer, isLegacyHelpAnswer } from '../../src/lib/helpFaq'
import { giving } from '../../src/lib/giving'
import { locales } from '../../src/lib/i18n'

test.each(locales)('Sponsorship offers and help agree in %s', (locale) => {
  const faq = helpFaq[locale]
  const price =
    locale === 'el'
      ? 'από ' + minimum / 100 + ' CHF'
      : (locale === 'en' ? 'from' : 'ab') + ' CHF ' + minimum / 100
  for (const offer of [
    homeCopy[locale].intro,
    mission[locale].intro,
    album[locale].support,
    journal[locale].together('Nyra'),
    faq.sponsor[1],
  ]) {
    expect(offer.toLocaleLowerCase(locale)).toContain(price.toLocaleLowerCase(locale))
  }
  expect(faq.recognition.join(' ')).toContain(String(recognition / 100))
  expect(faq.overdue).toContain(giving[locale].overdue)
  expect(faq.overdue.join(' ')).toContain('14')
  expect(faq.certificate).toContain(giving[locale].certificate)
  expect(association[locale].helfen.slice(2)).toEqual([
    faq.impact[0],
    faq.impact.slice(1).join('\n\n'),
  ])
})
test('Legacy help answers are distinguished from edited regional copy', () => {
  expect(isLegacyHelpAnswer(importedHelpAnswer)).toBe(true)
  expect(
    isLegacyHelpAnswer(
      'Mehrere Menschen können dieselbe Katze unterstützen. Für CHF 15 pro Monat erhältst du private Updates und kannst dem Team Fragen stellen.',
    ),
  ).toBe(true)
  expect(isLegacyHelpAnswer(importedHelpAnswer + ' Danke!')).toBe(false)
})
