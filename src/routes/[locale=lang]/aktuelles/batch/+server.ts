import { error, json } from '@sveltejs/kit'
import { diary, query } from '$lib/server/diary'
import type { RequestHandler } from './$types'

export const GET: RequestHandler = async ({ locals, url }) => {
  const params = query(url.searchParams)
  const start = Number(url.searchParams.get('start'))
  if (!Number.isSafeInteger(start) || start < 1 || start >= params.page) error(400)
  return json(await diary(locals, params, start, url.searchParams.get('after')))
}
