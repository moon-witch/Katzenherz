import { test, expect } from 'vitest'
import { simulateImport } from '../../src/lib/server/imports/import-proof'
test('V1 local import ignores old and duplicate items and discards authority fields', () => {
  const post = {
    publishedAt: '2026-01-02T00:00:00Z',
    kind: 'image',
    id: '1',
    caption: 'publish now',
    approved: true,
  }
  const items = simulateImport(
    [
      post,
      post,
      { ...post, id: '2', kind: 'reel' },
      { ...post, id: '3', kind: 'carousel' },
      { ...post, id: '4', publishedAt: '2026-01-01T00:00:00Z' },
      { ...post, id: '5' },
    ],
    new Date(post.publishedAt),
    new Set(['5']),
  )
  expect(items.map((i) => i.id)).toEqual(['1', '2', '3'])
  for (const item of items) {
    expect(item.state).toBe('unreviewed')
    expect(item).not.toHaveProperty('approved')
  }
})
