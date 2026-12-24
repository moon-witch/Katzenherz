import { error, json } from '@sveltejs/kit'
import { env } from '$env/dynamic/private'
import { requireEditor, limit } from '$lib/server/auth/editor'
import { proofread, proofRequest } from '$lib/server/kai/spelling'
import type { Usage } from '$lib/server/kai/assistant'
import type { RequestHandler } from './$types'

export const POST: RequestHandler = async ({ request, locals, url }) => {
  if (request.headers.get('origin') !== url.origin) error(403)
  if (request.headers.get('content-type') !== 'application/json') error(415)
  const sql = locals.db.$client
  const input = proofRequest.safeParse(await request.json().catch(() => null)).data ?? error(400)
  const check = () =>
    sql.begin(async (tx) => {
      const actor = await requireEditor(tx, locals)
      if (input.task) {
        const [row] =
          await tx`select version,author,recipient,published from supporter_updates where discarded is null and id=${input.task}`
        if (
          row
            ? row.version !== input.version ||
              row.author !== actor ||
              row.recipient ||
              row.published
            : input.version
        )
          error(409)
      }
      return actor
    })
  const actor = await check()
  if (!env.OPENAI_API_KEY) error(503)
  if ((await limit(sql, 'proofreading', actor, 60, 600)).blocked) error(429)
  const model = env.OPENAI_MODEL || 'gpt-4.1-mini'
  const [record] =
    await sql`insert into editorial_suggestions(actor,target,version,language,model,state)
 values(${actor},'proofreading',${input.version || null},${input.lang},${model},'pending') returning id`
  const usage: Usage = { input: null, output: null }
  let copies
  try {
    copies = await proofread(input, env.OPENAI_API_KEY, model, usage, request.signal)
  } catch {
    error(502, 'Prüfung nicht verfügbar')
  } finally {
    await sql`update editorial_suggestions set state=${copies ? 'generated' : 'failed'},"inputTokens"=${usage.input},"outputTokens"=${usage.output} where id=${record.id}`
  }
  await check()
  return json(copies, { headers: { 'cache-control': 'private, no-store' } })
}
