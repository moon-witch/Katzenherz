import { error, json } from '@sveltejs/kit'
import { env } from '$env/dynamic/private'
import { selection, suggest, type Usage } from '$lib/server/kai/assistant'
import { limit, requireEditor } from '$lib/server/auth/editor'
import { workspace } from '$lib/server/content/pages'
import type { RequestHandler } from './$types'

export const POST: RequestHandler = async ({ request, locals, url }) => {
  if (request.headers.get('origin') !== url.origin) error(403)
  if (request.headers.get('content-type') !== 'application/json') error(415)
  const data = selection.safeParse(await request.json().catch(() => null)).data ?? error(400)
  const sql = locals.db.$client
  async function check() {
    const actor = await sql.begin((tx) => requireEditor(tx, locals))
    if (data.section === 'profile' || data.section === 'story' || data.section === 'campaign') {
      const [head] =
        data.section === 'profile'
          ? await sql`select version from profile_drafts where animal=${data.task} and author=${actor}`
          : data.section === 'story'
            ? await sql`select version from kai_stories where entry=${data.task} and author=${actor} order by created desc limit 1`
            : await sql`select version from kai_campaigns where campaign=${data.task} and author=${actor} order by created desc limit 1`
      if ((head?.version ?? '') !== data.version) error(409)
    } else if (data.section === 'update') {
      const [current] =
        await sql`select from supporter_updates u join animals a on a.id=u.animal where u.id=${data.task} and u.author=${actor} and u.version=${data.version} and u.recipient is null and u.published is null and not a.memorial`
      if (!current) error(409)
    } else if (!('task' in data) && (await workspace(locals, data.section)).head !== data.version)
      error(409)
    return actor
  }
  if (
    /@|https?:|\b(?:iban|twint|paypal|passwort|passkey|spendendaten|zahlung|geheim|empfänger|private? nachricht|antwort|konto|telefon|anmeldecode)\b|\d[\d ().-]{5,}\d/i.test(
      data.notes,
    )
  )
    error(400)
  const actor = await check()
  const key = env.OPENAI_API_KEY
  if (!key) error(503)
  if ((await limit(sql, 'writing', actor, 8, 600)).blocked) error(429)
  const model = env.OPENAI_MODEL || 'gpt-4.1-mini'
  const [record] =
    await sql`insert into editorial_suggestions(actor,target,version,language,model,state)
    values(${actor},${data.section},${data.version || null},${data.language},${model},'pending') returning id`
  const usage: Usage = { input: null, output: null }
  let text: Awaited<ReturnType<typeof suggest>> | undefined
  try {
    text = await suggest(data, key, model, usage)
  } catch {
    error(502, 'Vorschlag nicht verfügbar')
  } finally {
    await sql`update editorial_suggestions set state=${text ? 'generated' : 'failed'},"inputTokens"=${usage.input},"outputTokens"=${usage.output} where id=${record.id}`
  }
  await check()
  return json(typeof text === 'string' ? { text } : text)
}
