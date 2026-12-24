import { test, expect } from 'vitest'
import { spelling } from '../../src/lib/server/spelling'
test('offers spelling corrections without replacing editorial names', async () => {
  expect(await spelling('de', ['Chania', 'KatzenHerz', 'Katzze', 'freundlcih', 'Katze'])).toEqual([
    { word: 'Katzze', replacement: 'Katze' },
    { word: 'freundlcih', replacement: 'freundlich' },
  ])
})
