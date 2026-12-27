import { expect, test } from 'vitest'
import sharp from 'sharp'
import { coats } from '../../src/lib/coat'
import { catalogueCoats } from '../../src/lib/server/animals/catalogueCoats'
import { estimateCoat } from '../../src/lib/server/animals/coat'
import { searchSuffix } from '../../src/lib/navigation/browse'
import { blank, profile } from '../../src/lib/profile'

test('only recognised coats are filterable or editable', () => {
  expect(searchSuffix({ color: 'unknown' })).toBe('')
  expect(searchSuffix({ color: 'ginger', page: '2' })).toBe('?color=ginger&page=2')
  expect(profile.safeParse({ ...blank, location: 'Chania', coat: 'unknown' }).success).toBe(false)
  expect(new Set(Object.values(catalogueCoats))).toEqual(new Set(coats))
})

test.each([
  ['#161616', 'black'],
  ['#fffefa', 'white'],
  ['#da8839', 'ginger'],
  ['#009900', undefined],
  ['#929292', undefined],
] as const)('coat estimate for %s', async (background, expected) => {
  const input = await sharp({ create: { width: 64, height: 64, channels: 3, background } })
    .png()
    .toBuffer()
  expect(await estimateCoat(input)).toBe(expected)
})
