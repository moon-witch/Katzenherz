import { test, expect } from 'vitest'
import { cleanOption, findOption } from '../../src/lib/editorial/profileOptions'
test('profile options keep the spelling of the existing choice', () => {
  expect(cleanOption('   Agia   Marina  ')).toBe('Agia Marina')
  expect(findOption(['Schüchtern'], '  SCHU\u0308CHTERN ')).toBe('Schüchtern')
  expect(findOption(['Chania'], 'Chani')).toBeUndefined()
})
