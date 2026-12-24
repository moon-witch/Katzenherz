import { error, json } from '@sveltejs/kit'
import { z } from 'zod'
import { requireEditor } from '$lib/server/auth/editor'
import { sessionStamp } from '$lib/server/auth/launch'
import { record } from '$lib/kai/chatRecord'
import type { RequestHandler } from './$types'

const change = z.strictObject({
  id: z.uuid(),
  revision: z.int().nonnegative(),
  state: record.optional(),
})
const reply = (data: unknown) => json(data, { headers: { 'cache-control': 'private, no-store' } })
const validate = (locals: App.Locals, r: Request) => {
  if (!locals.editor || r.headers.get('x-session') !== sessionStamp(locals)) error(403)
}
export const GET: RequestHandler = async ({ locals, request, url }) => {
  validate(locals, request)
  return locals.db.$client.begin(async (sql) => {
    const actor = await requireEditor(sql, locals)
    if (url.searchParams.has('id')) {
      const id = z.uuid().safeParse(url.searchParams.get('id')).data ?? error(400)
      const [row] =
        await sql`select id,revision,state from editor_chats where id=${id} and author=${actor}`
      return reply(row ?? error(404))
    }
    return reply(
      Array.from(
        await sql`select id,revision,updated,state->>'title' title,(state->>'done')::boolean done from editor_chats where author=${actor} order by updated desc,id`,
      ),
    )
  })
}
export const POST: RequestHandler = async ({ locals, request, url }) => {
  validate(locals, request)
  if (request.headers.get('origin') !== url.origin) error(403)
  if (request.headers.get('content-type') !== 'application/json') error(415)
  const body = await request.text()
  if (body.length > 256000) error(413)
  let data
  try {
    data = change.parse(JSON.parse(body))
  } catch {
    error(400)
  }
  const { id, revision, state } = data
  return locals.db.$client.begin(async (sql) => {
    const actor = await requireEditor(sql, locals)
    const [row] = !state
      ? await sql`delete from editor_chats where id=${id} and author=${actor} and revision=${revision} returning revision`
      : revision === 0
        ? await sql`insert into editor_chats(id,author,revision,state) values(${id},${actor},1,${JSON.stringify(state)}::jsonb) on conflict do nothing returning revision`
        : await sql`update editor_chats set revision=revision+1,updated=now(),state=${JSON.stringify(state)}::jsonb where id=${id} and author=${actor} and revision=${revision} returning revision`
    return reply(row ?? error(409))
  })
}
