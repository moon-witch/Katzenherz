import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { pathToFileURL } from 'node:url'
const read = (path) => readFileSync(path, 'utf8')
export function inventory(node, manager) {
  const expected = read('.node-version').trim()
  const pkg = JSON.parse(read('package.json'))
  const docker = read('ops/Dockerfile')
  const major = Number(expected.split('.')[0])
  if (
    pkg.engines?.node !== `>=${expected} <${major + 1}` ||
    !pkg.devDependencies['@types/node'].startsWith('^' + major + '.')
  )
    throw Error('Node engine floor and type declarations must match .node-version')
  const bases = [
    ...docker.matchAll(/^FROM (?!base AS build$)(\S+)/gm),
    ...read('ops/backup/image.mjs').matchAll(/FROM (node:\S+)/g),
  ].map((m) => m[1])
  if (
    expected !== node ||
    bases.length !== 3 ||
    !bases.every((image) => image.startsWith('node:' + expected + '-'))
  )
    throw Error('Node version differs between runtime, .node-version and container recipes')
  if (
    'pnpm@' + manager !== pkg.packageManager ||
    !docker.includes('npm install -g ' + pkg.packageManager + '\n')
  )
    throw Error('pnpm version differs between runtime, package and container')
  const ci = read('.github/workflows/check.yml')
  if (
    !ci.includes('node-version-file: .node-version') ||
    !ci.includes('pnpm/action-setup@') ||
    !ci.includes('pnpm install --frozen-lockfile')
  )
    throw Error('CI runtime settings changed')
  return {
    node,
    manager,
    bases,
    lock: createHash('sha256').update(read('pnpm-lock.yaml')).digest('hex'),
    actions: [...new Set(Array.from(ci.matchAll(/uses: (\S+)/g), (m) => m[1]))],
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  console.log(
    JSON.stringify(
      inventory(
        process.versions.node,
        execFileSync('pnpm', ['--version'], { encoding: 'utf8' }).trim(),
      ),
      null,
      2,
    ),
  )
}
