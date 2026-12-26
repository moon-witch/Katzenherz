import { execFileSync } from 'node:child_process'
import { chmod, chown, mkdir, mkdtemp, rename, rm, writeFile, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { createReadStream } from 'node:fs'
import { createHash } from 'node:crypto'
import { inputs, inspect } from './source.mjs'

const revision = '00f35d3afd0e4048ad2bc32bf47ec1927dc8b0fc'
const expected = 'c473ee677800bd8ac149b8552338f0995782b39ed14020179b42dbd112d94030'
const [mode, location, restore] = process.argv.slice(2)
if (!['save', 'verify', 'restore', 'service'].includes(mode) || !location)
  throw Error('Choose save, verify, restore or service and a storage directory')
const base = resolve(location)
const destination = join(base, revision)
const execute = (cwd, name, args) =>
  execFileSync(name, args, { cwd, stdio: ['ignore', 'inherit', 'inherit'], timeout: 600000 })
async function checksum(path) {
  const digest = createHash('sha256')
  for await (const part of createReadStream(path)) digest.update(part)
  return digest.digest('hex')
}
async function extract(file, folder) {
  await mkdir(folder)
  execute(folder, 'tar', ['-xf', file])
  return inspect(folder, expected)
}
async function save() {
  await mkdir(base, { recursive: true })
  const scratch = await mkdtemp(join(tmpdir(), 'kh-source-'))
  const work = await mkdtemp(join(base, '.pending-'))
  try {
    const file = join(work, 'source.tar')
    let cwd = process.cwd()
    if (mode === 'service') {
      cwd = scratch
      execute(cwd, 'git', ['init', '-q', '--bare'])
      execute(cwd, 'git', [
        'fetch',
        '--quiet',
        '--depth=1',
        'https://github.com/moon-witch/Katzenherz.git',
        revision,
      ])
    }
    execute(cwd, 'git', ['archive', '--format=tar', '--output=' + file, revision, '--', ...inputs])
    const details = await extract(file, join(scratch, 'check'))
    await writeFile(
      join(work, 'manifest.json'),
      JSON.stringify({ revision, ...details, sha256: await checksum(file) }) + '\n',
    )
    await rename(work, destination)
  } finally {
    await rm(scratch, { recursive: true, force: true })
    await rm(work, { recursive: true, force: true })
  }
}
async function verify() {
  const manifest = JSON.parse(await readFile(join(destination, 'manifest.json'), 'utf8'))
  const file = join(destination, 'source.tar')
  if (
    manifest.revision !== revision ||
    manifest.digest !== expected ||
    manifest.sha256 !== (await checksum(file))
  )
    throw Error('Invalid source backup')
  if (mode === 'restore') await extract(file, resolve(restore))
  console.log('Verified source archive', manifest)
}
try {
  await verify()
} catch (error) {
  if (error.code !== 'ENOENT' || !['service', 'save'].includes(mode)) throw error
  await save()
  await verify()
}
if (mode === 'service') {
  // The restore image runs as node (gid 1000), with this volume mounted read-only.
  for (const path of [
    destination,
    join(destination, 'manifest.json'),
    join(destination, 'source.tar'),
  ]) {
    await chown(path, 0, 1000)
    await chmod(path, path === destination ? 0o750 : 0o640)
  }
  const healthy = () => writeFile('/tmp/verified', String(Date.now()))
  await healthy()
  setInterval(async () => {
    await verify()
    await healthy()
  }, 3600000)
}
