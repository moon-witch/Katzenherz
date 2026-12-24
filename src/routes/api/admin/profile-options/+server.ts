import { error, json } from '@sveltejs/kit'
import { z } from 'zod'
import { sessionStamp } from '$lib/server/auth/launch'
import { requireEditor } from '$lib/server/auth/editor'
import { addOption } from '$lib/server/animals/profileOptions'
import { cleanOption } from '$lib/editorial/profileOptions'
import type { RequestHandler } from './$types'

const input = z.strictObject({
  field: z.enum(['personality', 'location']),
  value: z.string().max(400).transform(cleanOption),
})
export const POST: RequestHandler = async ({ locals, request, url }) => {
  if (
    request.headers.get('origin') !== url.origin ||
    request.headers.get('x-session') !== sessionStamp(locals)
  )
    error(403)
  if (request.headers.get('content-type') !== 'application/json') error(415)
  const { field, value } =
    input.safeParse(await request.json().catch(() => null)).data ?? error(400)
  const saved = await locals.db.$client.begin(async (sql) =>
    addOption(sql, await requireEditor(sql, locals), field, value, locals.requestId),
  )
  return json({ value: saved })
}
