import { error, json } from '@sveltejs/kit'
import { z } from 'zod'
import { locales } from '$lib/i18n'
import { limit, requireEditor } from '$lib/server/editor'
import { spelling } from '$lib/server/spelling'
import type { RequestHandler } from './$types'
const schema = z.strictObject({
  lang: z.enum(locales),
  words: z
    .array(z.string().regex(/^\p{L}{4,20}$/u))
    .min(1)
    .max(1000),
})
export const POST: RequestHandler = async ({ locals, request, url }) => {
  if (request.headers.get('origin') !== url.origin) error(403)
  if (request.headers.get('content-type') !== 'application/json') error(415)
  const sql = locals.db.$client
  const editor = await sql.begin((tx) => requireEditor(tx, locals))
  if ((await limit(sql, 'spelling', editor, 90, 60)).blocked) error(429)
  const { lang, words } =
    schema.safeParse(await request.json().catch(() => null)).data ?? error(400)
  return json(await spelling(lang, words), { headers: { 'cache-control': 'private, no-store' } })
}
