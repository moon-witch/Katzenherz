import { test, expect } from 'vitest'
import { storyChanges } from '../../src/lib/editorial/storyChanges'

test('keeps replaced words together and preserves both versions', () => {
  expect(storyChanges('Eigener Text', 'Ein sicherer Platz für Katzen.')).toEqual([
    { removed: 'Eigener Text', added: 'Ein sicherer Platz für Katzen.', same: '' },
  ])
  const before = 'Miau schläft.\n\nΓάτα im Hof!'
  const after = 'Miau ruht.\n\nΓάτα im Hof! Sie liebt Fisch.'
  const changes = storyChanges(before, after)
  expect(changes).toContainEqual({ removed: 'schläft', added: 'ruht', same: '' })
  expect(changes.map((c) => c.same + c.removed).join('')).toBe(before)
  expect(changes.map((c) => c.same + c.added).join('')).toBe(after)
  expect(storyChanges('Nur das.', 'Das.')).toContainEqual({
    removed: 'Nur das',
    added: 'Das',
    same: '',
  })
  expect(storyChanges('Γάτα', 'Γάτα')).toEqual([{ same: 'Γάτα', removed: '', added: '' }])
})
