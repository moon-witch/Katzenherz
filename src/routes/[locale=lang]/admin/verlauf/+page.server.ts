import { error, fail, redirect } from '@sveltejs/kit'
import { z } from 'zod'
import { Conflict, restoreProfile } from '$lib/server/publication'
import type { Actions, PageServerLoad } from './$types'

type Entry = {
  kind: 'profile'
  revision: string
  entity: string
  published: string
  title: string
  actor: string
  previous: string | null
  source: string | null
  approval: string
  audience: string
  base: string
  busy: boolean
  blocked: boolean
  number: number
}
const uuid = (value: unknown) => z.uuid().safeParse(value).data ?? error(400)
export const load: PageServerLoad = async ({ locals, url }) => {
  const sql = locals.db.$client
  const param = (name: string) =>
    url.searchParams.has(name) ? uuid(url.searchParams.get(name)) : null
  const entity = param('entity'),
    revision = param('revision'),
    before = param('before')
  const rows = await sql<Entry[]>`
 select h.*,u.name actor from profile_history h join users u on u.id=h.author
 where (${entity}::uuid is null or h.entity=${entity}) and (${revision}::uuid is null or h.revision=${revision})
 and (${before}::uuid is null or (h.published,h.revision)<(select published,revision from profile_history where revision=${before}))
 order by h.published desc,h.revision desc limit 21`
  if ((before || revision) && !rows.length) error(404)
  const [detail] = revision
    ? await sql<
        { body: string; alt: string }[]
      >`select content->>'story' body,content->>'alt' alt from profile_publications where revision=${revision}`
    : []
  return { items: Array.from(rows.slice(0, 20)), more: rows.length > 20, detail, entity, before }
}
export const actions = {
  restore: async ({ locals, request }) => {
    const fields = await request.formData()
    const id = uuid(fields.get('entity')),
      base = uuid(fields.get('base')),
      revision = uuid(fields.get('revision'))
    if (fields.get('kind') !== 'profile') error(400)
    try {
      await restoreProfile(locals, id, base, revision)
    } catch (e) {
      if (e instanceof Conflict)
        return fail(409, {
          problem:
            'Die Fassung ist veraltet, gesperrt oder bereits in Bearbeitung. Bitte den Verlauf neu laden.',
        })
      throw e
    }
    redirect(303, '/' + locals.locale + '/admin/katzen/' + id)
  },
} satisfies Actions
