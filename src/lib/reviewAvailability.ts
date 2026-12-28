const end = Date.parse('2027-02-01T00:00:00+01:00')
export function showReviewCorner(path: string, now = Date.now()) {
  return path.split('/')[1] !== 'jahresrueckblick-2026' && now < end
}
