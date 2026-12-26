import { createHash, randomUUID } from 'node:crypto'
import { link, mkdir, open, readFile, unlink } from 'node:fs/promises'
import { join } from 'node:path'

const digest = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')
function folder(root: string, bucket: string, key: string) {
  if (
    !/^kh-(private|staged|public)$/.test(bucket) ||
    !key.split('/').every((part) => /^[a-zA-Z0-9_-]+$/.test(part))
  )
    throw Error('Invalid media reference')
  return join(root, bucket, key)
}
// Publish a complete copy before the primary write. A retry never overwrites an earlier version.
export async function archiveMedia(root: string, bucket: string, key: string, bytes: Uint8Array) {
  const dir = folder(root, bucket, key)
  const checksum = digest(bytes)
  const temp = join(dir, '.' + randomUUID())
  await mkdir(dir, { recursive: true, mode: 0o700 })
  const file = await open(temp, 'wx', 0o600)
  try {
    try {
      await file.writeFile(bytes)
      await file.sync()
    } finally {
      await file.close()
    }
    try {
      await link(temp, join(dir, checksum))
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
      await recoverMedia(root, bucket, key, checksum)
    }
    const parent = await open(dir, 'r')
    try {
      await parent.sync()
    } finally {
      await parent.close()
    }
    return checksum
  } finally {
    await unlink(temp)
  }
}
export async function recoverMedia(root: string, bucket: string, key: string, checksum: string) {
  if (!/^[a-f0-9]{64}$/.test(checksum)) throw Error('Invalid checksum')
  const bytes = await readFile(join(folder(root, bucket, key), checksum))
  if (digest(bytes) !== checksum) throw Error('Media backup damaged')
  return bytes
}
