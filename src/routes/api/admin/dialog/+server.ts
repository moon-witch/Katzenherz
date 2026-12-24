import { error, json } from '@sveltejs/kit'
import { env } from '$env/dynamic/private'
import { leadInput } from '$lib/searchCopy'
import { turn } from '$lib/kai/dialog'
import { classify, tasks } from '$lib/kai/workspace'
import { limit, requireEditor } from '$lib/server/auth/editor'
import { proposeLead, planTurn, type Usage } from '$lib/server/kai/assistant'
import type { RequestHandler } from './$types'

export const POST: RequestHandler = async ({ locals, request, url }) => {
  if (request.headers.get('origin') !== url.origin) error(403)
  if (request.headers.get('content-type') !== 'application/json') error(415)
  const sql = locals.db.$client
  const check = () => sql.begin((tx) => requireEditor(tx, locals))
  const actor = await check()
  const raw = await request.json().catch(() => null)
  const input = leadInput.safeParse(raw).data ?? turn.safeParse(raw).data ?? error(400)
  const kind = 'instruction' in input ? classify(input.instruction) : undefined
  if (kind && (kind === 'queue' || tasks[kind].model === 'none' || kind === 'update')) error(400)
  if (!env.OPENAI_API_KEY) error(503)
  if ((await limit(sql, 'writing', actor, 8, 600)).blocked) error(429)
  const model = env.OPENAI_MODEL || 'gpt-4.1-mini'
  const [record] =
    await sql`insert into editorial_suggestions(actor,target,language,model,state) values(${actor},${'heading' in input ? 'public-lead' : 'dialog'},${input.language},${model},'pending') returning id`
  const usage: Usage = { input: null, output: null }
  let proposal
  try {
    proposal =
      'heading' in input
        ? await proposeLead(input, env.OPENAI_API_KEY, model, usage)
        : await planTurn(input, env.OPENAI_API_KEY, model, usage)
  } catch {
    error(502, 'Vorschlag nicht verfügbar')
  } finally {
    await sql`update editorial_suggestions set state=${proposal ? 'generated' : 'failed'},"inputTokens"=${usage.input},"outputTokens"=${usage.output} where id=${record.id}`
  }
  await check()
  return json(proposal, { headers: { 'cache-control': 'private, no-store' } })
}
