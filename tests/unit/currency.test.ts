import { expect, test } from 'vitest'
import { priceText, offerMoney, campaignMoney } from '../../src/lib/giving'
import { visitorCurrency } from '../../src/lib/server/country'
import { readRates } from '../../src/lib/server/payments/rates'
import { checkoutRoutes } from '../../src/lib/server/payments/routes'
test('country, manual override and fallback are independent of language', () => {
  for (const address of ['195.186.1.162', '::ffff:195.186.1.162', '2a02:1200::1'])
    expect(visitorCurrency(undefined, address)).toBe('CHF')
  for (const address of ['8.8.8.8', '127.0.0.1', 'unknown', '::1'])
    expect(visitorCurrency('invalid', address)).toBe('EUR')
  expect(visitorCurrency('EUR', '195.186.1.162')).toBe('EUR')
  expect(visitorCurrency('CHF', '8.8.8.8')).toBe('CHF')
  expect(checkoutRoutes('monthly:PayPal', 'EUR').monthly).toEqual([])
})
test('ECB observations require a date and a positive CHF rate', () => {
  const xml = `<Cube time='2026-12-23'><Cube currency='USD' rate='1.0678'/><Cube currency="CHF" rate="0.9249"/></Cube>`
  expect(readRates(xml)).toEqual([{ day: '2026-12-23', rate: '0.9249' }])
  for (const source of [
    '',
    xml.replace('CHF', 'JPY'),
    xml.replace('0.9249', '0'),
    xml.replace('12-23', '02-31'),
  ])
    expect(() => readRates(source)).toThrow()
})

test('EUR offers show the fixed CHF price and estimates retain the actual CHF balance', () => {
  expect(priceText('Ab CHF 15 und CHF 50', 'EUR')).toBe('Ab EUR 15 (CHF 15) und EUR 50 (CHF 50)')
  expect(priceText('Από 15 CHF', 'EUR')).toBe('Από 15 EUR (15 CHF)')
  expect(priceText('15 Franken', 'EUR')).toBe('15 Euro (CHF 15)')
  expect(priceText('Ab CHF 15', 'CHF')).toBe('Ab CHF 15')
  expect(offerMoney('de', 2850, 'EUR')).toMatch(/28,50\s*EUR \(28,50\s*CHF\)/)
  expect(campaignMoney('de', 9000, { currency: 'EUR', eurRate: 0.9 })).toMatch(
    /≈ 100,00\s*EUR \(90,00\s*CHF\)/,
  )
})
