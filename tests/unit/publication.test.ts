import { test, expect } from 'vitest'
import { publication } from '../../ops/checks/publication'
test('review candidates bind the original archive and leave rights, translations and approvals open', async () => {
  const { records, excluded } = await publication()
  expect(records.filter((r) => r.kind === 'profile')).toHaveLength(143)
  expect(records.filter((r) => r.kind === 'story')).toHaveLength(189)
  expect(records.filter((r) => !r.original)).toHaveLength(188)
  expect(
    records.every(
      (r) =>
        r.decision === 'hold' &&
        r.language.el === 'fallback' &&
        r.images.every((i) => i.rights === 'pending' && /^[a-f0-9]{64}$/.test(i.sha256)),
    ),
  ).toBe(true)
  expect(records.flatMap((r) => r.images)).toHaveLength(512)
  expect(excluded).toHaveLength(6)
})
