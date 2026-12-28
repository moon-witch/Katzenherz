import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { z } from 'zod'
import { publication } from './publication'

const hash = z.string().regex(/^[0-9a-f]{64}$/)
const record = z.object({
  kind: z.enum(['profile', 'story']),
  id: z.uuid(),
  source: z.url(),
  original: z.iso.date().nullable(),
  sha256: hash,
  images: z.array(
    z.object({ file: z.string(), sha256: hash, rights: z.enum(['pending', 'approved', 'denied']) }),
  ),
  language: z.record(
    z.enum(['de', 'de-CH', 'en', 'el']),
    z.enum(['review', 'approved', 'fallback']),
  ),
  decision: z.enum(['hold', 'approved', 'exclude']),
})
const schema = z.object({ schema: z.literal(1), records: z.array(record) })
type Item = z.infer<typeof record>
function index(input: unknown) {
  const rows = schema.parse(input).records
  const byId = new Map(rows.map((r) => [r.id, r]))
  if (byId.size !== rows.length) throw Error('Duplicate archive identity')
  return byId
}
function changes(a: Item, b: Item) {
  return (
    a.kind !== b.kind ||
    a.source !== b.source ||
    a.sha256 !== b.sha256 ||
    a.original !== b.original ||
    a.images.length !== b.images.length ||
    a.images.some((img, i) => img.sha256 !== b.images[i].sha256 || img.file !== b.images[i].file)
  )
}
// Only take identities and content from the current, independently verified archive.
export function compareArchives(reviewed: unknown, current: unknown) {
  const prior = index(reviewed),
    next = index(current)
  const records = Array.from(next.values(), (r) => {
    const before = prior.get(r.id)
    const change = !before ? 'added' : changes(before, r) ? 'changed' : 'unchanged'
    const item = before && change === 'unchanged' ? before : r
    const approved =
      change === 'unchanged' &&
      item.decision === 'approved' &&
      item.language.de === 'approved' &&
      item.images.every((i) => i.rights === 'approved')
    return {
      ...item,
      change,
      approved,
      missingDate: !r.original,
      languageGaps: Object.entries(item.language)
        .filter(([, v]) => v !== 'approved')
        .map(([k]) => k),
      missingRights: item.images.filter((i) => i.rights !== 'approved').length,
    }
  })
  return {
    schema: 1,
    records,
    removed: [...prior.keys()].filter((k) => !next.has(k)),
    eligible: records.filter((r) => r.approved).map((r) => r.id),
  }
}
export const readPrivate = (file: string) => JSON.parse(readFileSync(file, 'utf8'))
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    const current = await publication()
    const comparison = compareArchives(readPrivate(process.argv[2]), current)
    console.log(JSON.stringify({ ...comparison, excluded: current.excluded }, null, 2))
  } catch {
    console.error('Check the reviewed manifest and pinned archive privately.')
    process.exitCode = 1
  }
}
