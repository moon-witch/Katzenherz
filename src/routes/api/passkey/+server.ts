import { error, json } from '@sveltejs/kit'
import { options } from '$lib/server/auth/passkeys'
import { limit } from '$lib/server/auth/editor'
import type { RequestHandler } from './$types'
export const POST: RequestHandler = async ({ locals, request }) => {
  if (
    !locals.editorPending ||
    !locals.sid ||
    request.headers.get('origin') !== locals.origin ||
    request.headers.get('content-type') !== 'application/json'
  )
    error(403)
  if ((await limit(locals.db.$client, 'passkey', locals.sid, 24, 600)).blocked) error(429)
  try {
    const body = await request.json()
    if (body.step === 'options') return json(await options(locals, body.register === true))
    if (body.step === 'finish')
      return json(
        await locals.auth.api.finishPasskey({
          headers: request.headers,
          body: { response: body.response },
        }),
      )
  } catch {
    error(403)
  }
  error(400)
}
