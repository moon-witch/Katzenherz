import { expect, test } from 'vitest'
import { destination } from '../../src/lib/server/auth/member'

test('login returns to current member pages and drops retired destinations', () => {
  const cat = '00000000-0000-4000-8000-000000000010'
  for (const path of ['wirkung', 'benachrichtigungen', 'geschenke', 'fragen/' + cat])
    expect(destination(path)).toBe('')
  for (const path of ['zahlungen', 'konto', 'patenschaften', 'fragen', 'katzen/' + cat])
    expect(destination(path)).toBe(path)
})
