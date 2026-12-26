import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { deepStrictEqual, ok } from 'node:assert'
import { inventory } from './runtime.mjs'
const folder = process.argv[2]
const read = (file) => readFileSync(join(folder, file), 'utf8')
const actual = JSON.parse(read('runtime.json'))
deepStrictEqual(actual, inventory(actual.node, actual.manager))
const base = read('base.txt')
ok(base.includes('docker.io/library/' + actual.bases[0]))
const digest = base.match(/^Digest:\s+(sha256:[a-f0-9]{64})$/m)?.[1]
ok(digest)
const [graph] = JSON.parse(read('dependencies.json'))
const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
deepStrictEqual(graph.name, pkg.name)
const [installed] = JSON.parse(
  execFileSync('pnpm', ['list', '--depth', '0', '--json'], { encoding: 'utf8' }),
)
let checked = 0
for (const section of ['dependencies', 'devDependencies']) {
  for (const key of Object.keys(pkg[section])) {
    ok(graph[section][key]?.version, 'Missing dependency ' + key)
    deepStrictEqual(graph[section][key].version, installed[section][key].version, key)
    checked++
  }
}
console.log({ checked, digest, lock: actual.lock })
