import { env } from '$env/dynamic/private'
import { error, json, isHttpError } from '@sveltejs/kit'
import { coatRequest, kaiCoat } from '$lib/server/kai/coatTool'
import { coatEnabled } from '$lib/server/kai/coatVision'
import type { RequestHandler } from './$types'

export const POST: RequestHandler = async ({ locals, request, url }) => {
  if (request.headers.get('origin') !== url.origin) error(403)
  if (request.headers.get('content-type') !== 'application/json') error(415)
  const input = coatRequest.safeParse(await request.json().catch(() => null))
  if (!input.success) error(400)
  if (!env.OPENAI_API_KEY || !coatEnabled(env)) error(503)
  try {
    return json(await kaiCoat(locals, input.data, env.OPENAI_API_KEY), {
      headers: { 'cache-control': 'private, no-store' },
    })
  } catch (e) {
    if (isHttpError(e)) throw e
    error(502, 'Farbvorschlag nicht verfügbar')
  }
}
