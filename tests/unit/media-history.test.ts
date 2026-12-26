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
