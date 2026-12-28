import { test, expect } from 'vitest'
import { showReviewCorner } from '../../src/lib/reviewAvailability'
test('the Zurich cutoff hides the corner on every surface, with no self-link before it', () => {
  const cutoff = Date.parse('2027-01-31T23:00:00Z')
  for (const path of ['', '/helfen', '/mein-bereich/konto', '/admin/beitraege']) {
    expect(showReviewCorner(path, cutoff - 1)).toBe(true)
    expect(showReviewCorner(path, cutoff)).toBe(false)
    expect(showReviewCorner(path, cutoff + 1)).toBe(false)
  }
  expect(showReviewCorner('/jahresrueckblick-2026', cutoff - 1)).toBe(false)
})
