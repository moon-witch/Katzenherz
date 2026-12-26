// Generate a private review list from archive inputs only. No DB, publication or approval.
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { selection } from '../../src/lib/server/selection'
import { sections } from '../../src/lib/association'

const hash = (value: string | Buffer) => createHash('sha256').update(value).digest('hex')
const archive = 'docs/design/assets/website/'
export async function publication() {
  const checks = JSON.parse(await readFile('ops/checks/catalogue-review.json', 'utf8'))
  const load = async (name: string) => {
    const raw = await readFile('ops/' + name + '.json')
    if (hash(raw) !== checks.sha256[name]) throw Error('Review changed archive first')
    return JSON.parse(raw.toString())
  }
  const catalogue: { id: string; source: string; date: string; photos: string[] }[] =
    await load('catalogue')
  const regional: { entry: string; source: string; photo: string | null }[] = await load('regional')
  const first = selection[0]
  const inputs = [
    ...catalogue.map((row) => ({
      kind: 'profile',
      id: row.id,
      row,
      photos: row.photos.map((p) => archive + p),
    })),
    ...selection.map((row) => ({
      kind: 'profile',
      id: row.id,
      row,
      photos: ['static/photos/' + row.photo + '.webp'],
    })),
    ...regional.map((row) => ({
      kind: 'story',
      id: row.entry,
      row,
      photos: row.photo ? [archive + row.photo] : [],
    })),
    {
      kind: 'story',
      id: '41c9da1f-c9dd-46a0-964b-4931dc180311',
      row: first,
      photos: ['static/photos/' + first.photo + '.webp'],
    },
  ]
  const ids = new Set<string>(),
    sources = new Set<string>()
  const records = []
  for (const { kind, id, row, photos } of inputs) {
    if (
      ids.has(id) ||
      sources.has(kind + row.source) ||
      !row.source.startsWith('https://www.katzenherz.ch/')
    )
      throw Error('Duplicate or unknown source')
    ids.add(id)
    sources.add(kind + row.source)
    const images = await Promise.all(
      photos.map(async (file) => ({ file, sha256: hash(await readFile(file)), rights: 'pending' })),
    )
    records.push({
      kind,
      id,
      source: row.source,
      original: 'date' in row ? row.date : null,
      sha256: hash(JSON.stringify(row)),
      images,
      language: { de: 'review', 'de-CH': 'fallback', en: 'fallback', el: 'fallback' },
      decision: 'hold',
    })
  }
  return {
    schema: 1,
    records,
    excluded: [
      ...sections.map((section) => ({
        section,
        reason: 'Association text needs separate approval',
      })),
      {
        section: 'other',
        reason: 'All unlisted sources, fixtures, campaigns, staging edits and private records',
      },
    ],
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const manifest = await publication()
  const data = JSON.stringify(manifest, null, 2) + '\n'
  await mkdir('.local/publication', { recursive: true, mode: 0o700 })
  const file = '.local/publication/' + hash(data) + '.json'
  await writeFile(file, data, { mode: 0o600 })
  console.log(
    file,
    manifest.records.length,
    'pending',
    manifest.records.filter((x) => !x.original).length,
    'undated',
  )
}
