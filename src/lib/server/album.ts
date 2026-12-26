import { anchor, checkRevision } from './continuation'
import { catalogue, albumKeys } from './catalogue'
import { introduction } from './introductions'

export const batchSize = 24

// A normal scroll requests just one batch. Shared links and history restoration
// can also request a continuous range ending at the last batch reached.
export async function albumBatch(
  locals: App.Locals,
  filters: Record<string, string>,
  start: number,
  end: number,
  after: string | null = null,
) {
  const prior = start ? anchor(after) : null
  return locals.db.transaction(
    async (tx) => {
      const db = tx
      const keys = await albumKeys(
        db,
        locals.fixtures,
        filters,
        prior?.id ?? null,
        (end - start) * batchSize,
      )
      const last = keys.at(-1)
      checkRevision(prior, last?.revision)
      const rows = last
        ? await catalogue(
            { ...locals, db },
            { filters, excerpts: true, ids: keys.map((k) => k.id) },
          )
        : []
      return {
        continuation: last ? last.revision + '.' + last.id : null,
        total: last?.total ?? 0,
        cats: rows.map((cat) => ({
          id: cat.id,
          name: cat.name,
          location: cat.location,
          photo: cat.photo,
          alt: cat.alt,
          available: cat.available,
          language: cat.language,
          story: introduction(cat),
          saved: cat.saved,
        })),
      }
    },
    { isolationLevel: 'repeatable read', accessMode: 'read only' },
  )
}
