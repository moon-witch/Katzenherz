import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import { mkdirSync, rmdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export function sourceDigest(revision) {
  if (!/^[a-f0-9]{40}$/.test(revision)) throw Error('Use a full commit')
  return (
    'sha256:' +
    createHash('sha256')
      .update(
        execFileSync('git', ['ls-tree', '-r', '--full-tree', revision], {
          maxBuffer: 32 * 1024 * 1024,
        }),
      )
      .digest('hex')
  )
}
const docker = (...args) => execFileSync('docker', args, { encoding: 'utf8' }).trim()
export function verifyImage(image, revision, digest) {
  if (
    !/^[a-f0-9]{40}$/.test(revision) ||
    !/^sha256:[a-f0-9]{64}$/.test(digest) ||
    !/^sha256:[a-f0-9]{64}$/.test(image.Id) ||
    image.Config.Labels?.['org.opencontainers.image.revision'] !== revision ||
    image.Config.Labels?.['art.moonwitch.source'] !== digest ||
    !image.Config.Env.includes('KH_IMAGE_REVISION=' + revision)
  )
    throw Error('Release identity mismatch')
  return image.Id
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [, , mode, revision, digest, builder, ...containers] = process.argv
  if (mode === 'digest') console.log(sourceDigest(revision))
  else {
    if (
      !['pin', 'check'].includes(mode) ||
      !/^[a-z0-9]{24}$/.test(builder) ||
      !/^[a-f0-9]{40}$/.test(revision)
    )
      throw Error('Expected pin or check, revision, digest and builder UUID')
    const tag = builder + ':' + revision
    const lock = join(tmpdir(), 'kh-pin-' + builder)
    mkdirSync(lock)
    try {
      const inspect = (ref) =>
        verifyImage(JSON.parse(docker('image', 'inspect', ref))[0], revision, digest)
      if (mode === 'pin') {
        const id = inspect(builder + ':latest')
        if (!docker('image', 'ls', '--quiet', '--filter', 'reference=' + tag))
          docker('image', 'tag', id, tag)
        if (inspect(tag) !== id) throw Error('Refusing to move release tag')
      }
      const id = inspect(tag)
      for (const name of containers) {
        if (
          !/^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(name) ||
          docker('container', 'inspect', '--format', '{{.Image}}', name) !== id
        )
          throw Error('Container image mismatch')
      }
      console.log(JSON.stringify({ revision, digest, tag, id, containers: containers.length }))
    } finally {
      rmdirSync(lock)
    }
  }
}
