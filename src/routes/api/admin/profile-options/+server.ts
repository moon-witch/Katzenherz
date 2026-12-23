import { error, json } from '@sveltejs/kit'
import { z } from 'zod'
import { sessionStamp } from '$lib/server/launch'
import { requireEditor } from '$lib/server/editor'
import { profileOptions } from '$lib/server/profileOptions'
import { cleanOption, findOption, optionKey } from '$lib/profileOptions'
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
  if (!value || value.length > (field === 'location' ? 100 : 200) || /\p{Cc}/u.test(value))
    error(400)
  const saved = await locals.db.$client.begin(async (sql) => {
    const actor = await requireEditor(sql, locals)
    await sql`select pg_advisory_xact_lock(hashtextextended('kai-options',9))`
    const existing = findOption((await profileOptions(sql))[field], value)
    if (existing) return existing
    const key = optionKey(value)
    if ((await sql`select from kai_options where field=${field} and key=${key}`).length) error(409)
    const [created] =
      await sql`insert into profile_options(field,key,value) values(${field},${key},${value}) on conflict(field,key) do nothing returning id`
    if (created) {
      await sql`insert into audit(actor,action,target,request) values(${actor},'profile-option-added',${created.id},${locals.requestId})`
      return value
    }
    const [row] = await sql`select value from profile_options where field=${field} and key=${key}`
    return row.value as string
  })
  return json({ value: saved })
}
