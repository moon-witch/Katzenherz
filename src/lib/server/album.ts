import { catalogue } from './catalogue'
import { introduction } from './introductions'

export const batchSize = 24

// A normal scroll requests just one batch. Shared links and history restoration
// can also request a continuous range ending at the last batch reached.
export async function albumBatch(
  locals: App.Locals,
  filters: Record<string, string>,
  start: number,
  end: number,
) {
  const rows = await catalogue(locals, {
    filters,
    excerpts: true,
    offset: start * batchSize,
    limit: (end - start) * batchSize,
  })
  return {
    total: rows[0]?.total ?? 0,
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
}
