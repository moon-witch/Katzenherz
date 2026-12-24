import { test, expect } from 'vitest'
import { dates } from '../../src/lib/donations/gifts'
test('Gift cards show the last included day after calendar clamping', () => {
  expect(dates('en', '2026-12-25', 3)).toBe('Dec 25, 2026 – Mar 24, 2027')
  expect(dates('en', '2028-02-29', 12)).toBe('Feb 29, 2028 – Feb 27, 2029')
})
