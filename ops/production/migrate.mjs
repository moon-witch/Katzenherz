// Run from the reviewed checkout on the Docker host. Never put secrets in container metadata.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { verifyImage, sourceDigest } from '../checks/images.mjs'

const docker = (args, input) =>
  execFileSync('docker', args, {
    input,
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe'],
    timeout: 600000,
  }).trim()
export function migrateOnce(
  { image, revision, digest, network, owner, runtime, count },
  command = docker,
) {
  if (
    !/^sha256:[a-f0-9]{64}$/.test(image) ||
    !/^[a-zA-Z0-9][a-zA-Z0-9_.-]+$/.test(network) ||
    !owner ||
    !/^[a-f0-9]{64}$/.test(runtime) ||
    runtime === owner ||
    !Number.isSafeInteger(count) ||
    count < 1
  )
    throw Error('Invalid settings')
  const inspect = (kind, ref) => JSON.parse(command([kind, 'inspect', ref]))[0]
  if (
    !inspect('network', network).Internal ||
    verifyImage(inspect('image', image), revision, digest) !== image
  )
    throw Error('Invalid image or network')
  const id = command([
    'create',
    '-i',
    '--network',
    network,
    '--read-only',
    '--cap-drop=ALL',
    '--security-opt=no-new-privileges',
    '-e',
    'KH_STAGE=production',
    '-e',
    'KH_MAIL_APPROVED=rehearsal',
    '-e',
    'KH_PAUSED_CHECKOUTS=all',
    '-e',
    'KH_EXPECTED_REVISION=' + revision,
    image,
    'node',
    'build/migrate.mjs',
  ])
  if (!/^[a-f0-9]{64}$/.test(id)) throw Error('Missing container')
  try {
    const output = command(['start', '-ai', id], JSON.stringify({ owner, runtime }))
    const c = inspect('container', id)
    if (
      c.Id !== id ||
      c.Image !== image ||
      c.State.Status !== 'exited' ||
      c.State.ExitCode !== 0 ||
      c.State.OOMKilled
    )
      throw Error('Migration failed')
    const receipt = JSON.parse(output)
    if (receipt.applied !== count || receipt.restricted !== true || receipt.revision !== revision)
      throw Error('Invalid migration receipt')
    return { revision, image, applied: count, restricted: true }
  } finally {
    if (command(['rm', '-fv', id]) !== id) throw Error('Container cleanup unconfirmed')
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    const [image, revision, network, ...extra] = process.argv.slice(2)
    if (
      extra.length ||
      process.env.KH_MIGRATE_REVISION !== revision ||
      !revision ||
      execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim() !== revision ||
      execFileSync('git', ['status', '--porcelain'], { encoding: 'utf8' }).trim()
    )
      throw Error()
    const count = JSON.parse(readFileSync('migrations/meta/_journal.json', 'utf8')).entries.length
    console.log(
      JSON.stringify(
        migrateOnce({
          image,
          revision,
          digest: sourceDigest(revision),
          network,
          owner: process.env.KH_DB_PASSWORD,
          runtime: process.env.KH_RUNTIME_PASSWORD,
          count,
        }),
      ),
    )
  } catch {
    console.error(
      'Migration unconfirmed. Keep traffic paused and inspect the private job and database.',
    )
    process.exitCode = 1
  }
}
