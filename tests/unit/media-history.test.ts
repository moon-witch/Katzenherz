import { test, expect } from 'vitest'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { archiveMedia, recoverMedia } from '../../src/lib/server/media/history'

test('media history preserves revisions, isolates buckets and detects damaged copies', async () => {
  const root = await mkdtemp(join(tmpdir(), 'kh-history-'))
  try {
    const save = (value: string) =>
      archiveMedia(root, 'kh-private', 'photo/480', Buffer.from(value))
    const [first, again, next] = await Promise.all([save('first'), save('first'), save('next')])
    expect(first).toBe(again)
    expect(next).not.toBe(first)
    expect((await recoverMedia(root, 'kh-private', 'photo/480', first)).toString()).toBe('first')
    await expect(recoverMedia(root, 'kh-public', 'photo/480', first)).rejects.toThrow()
    await expect(archiveMedia(root, 'kh-private', '../test', Buffer.from('x'))).rejects.toThrow()
    await writeFile(join(root, 'kh-private/photo/480', first), 'changed')
    await expect(save('first')).rejects.toThrow('damaged')
    await expect(recoverMedia(root, 'kh-private', 'photo/480', first)).rejects.toThrow('damaged')
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('restore rejects ambiguous or missing versions and warns on unsafe cutover conditions', async () => {
  const { verifyMedia, alerts } = await import('../../ops/checks/vault')
  const root = await mkdtemp(join(tmpdir(), 'kh-versions-'))
  try {
    const key = 'cat/original',
      bucket = 'kh-private',
      checksum = await archiveMedia(root, bucket, key, new Uint8Array([5, 4, 3]))
    const item = { key, bucket, checksum }
    expect(await verifyMedia(root, [item])).toEqual({ objects: 1, bytes: 3 })
    await expect(verifyMedia(root, [item, item])).rejects.toThrow()
    await expect(verifyMedia(root, [{ ...item, key: 'other' }])).rejects.toThrow()
    expect(
      alerts({
        free: 0.14,
        baseHours: 27,
        archiveFailed: true,
        pendingMinutes: 0,
        leases: 2,
        failedJobs: 1,
      }),
    ).toHaveLength(5)
    expect(
      alerts({
        free: 0.5,
        baseHours: 1,
        archiveFailed: false,
        pendingMinutes: 0,
        leases: 0,
        failedJobs: 0,
      }),
    ).toEqual([])
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
