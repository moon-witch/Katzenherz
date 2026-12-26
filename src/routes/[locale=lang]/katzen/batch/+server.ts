import { json, error } from '@sveltejs/kit'
import { searchValues } from '$lib/navigation/browse'
import { albumBatch } from '$lib/server/album'
import type { RequestHandler } from './$types'

export const GET: RequestHandler = async ({ locals, url }) => {
  const filters = searchValues(url.searchParams)
  const end = Number(filters.page)
  const start = Number(url.searchParams.get('start'))
  if (!Number.isSafeInteger(start) || start < 1 || !end || end <= start) error(400)
  return json(await albumBatch(locals, filters, start, end, url.searchParams.get('after')))
}
