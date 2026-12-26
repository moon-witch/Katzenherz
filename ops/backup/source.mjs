// Run only against an extracted source snapshot. Never include a DB or live data.
import { createHash } from 'node:crypto'
import { readFile, readdir, lstat } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
export const inputs = [
  'docs/design/assets/website',
  'ops/catalogue.json',
  'ops/regional.json',
  'src/lib/server/selection.ts',
  'static/photos',
  'static/logo.png',
]
const hash = (b) => createHash('sha256').update(b).digest('hex')
export async function inspect(root, expected) {
  const files = new Map()
  async function visit(name) {
    const path = join(root, name)
    const info = await lstat(path)
    if (info.isDirectory()) {
      for (const entry of (await readdir(path)).sort()) await visit(name + '/' + entry)
    } else if (info.isFile()) files.set(name, [info.size, hash(await readFile(path))])
    else throw Error('Unsupported file in snapshot')
  }
  for (const name of inputs) await visit(name)
  const web = inputs[0] + '/'
  const json = async (name) => JSON.parse(await readFile(join(root, name), 'utf8'))
  const manifest = Object.values(await json(web + 'manifest.json'))
  for (const { file, bytes, sha256 } of manifest) {
    const entry = files.get(web + file)
    if (!entry || entry[0] !== bytes || entry[1] !== sha256)
      throw Error('Missing or changed source asset ' + file)
  }
  const pages = await json(web + 'pages.json')
  const catalogue = await json('ops/catalogue.json'),
    regional = await json('ops/regional.json')
  for (const file of [
    ...catalogue.flatMap((x) => x.photos),
    ...regional.map((x) => x.photo).filter(Boolean),
  ]) {
    if (!files.has(web + file)) throw Error('Missing reset asset')
  }
  const digest = hash(JSON.stringify([...files]))
  if (expected && expected !== digest) throw Error('Source inventory mismatch')
  return {
    digest,
    files: files.size,
    bytes: [...files.values()].reduce((sum, [size]) => sum + size, 0),
    pages: Object.keys(pages).length,
    assets: manifest.length,
    profiles: catalogue.length,
    regional: regional.length,
  }
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  console.log(JSON.stringify(await inspect(process.argv[2] || '.', process.argv[3])))
}
