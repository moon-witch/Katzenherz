import { error, fail, redirect } from '@sveltejs/kit'
import { z } from 'zod'
import { Conflict, restoreProfile } from '$lib/server/publication'
import type { Actions, PageServerLoad } from './$types'

type Entry = {
  kind: 'profile' | 'update' | 'answer' | 'memorial'
  body: string | null
  alt: string | null
  deliveries: { id: string; state: string; events: { state: string; at: string | null }[] }[]
  counts: Record<string, number>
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
  number: number | null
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
 select h.kind,h.revision,h.entity,h.published,h.title,h.previous,h.source,h.approval,h.audience,h.base,h.busy,h.blocked,h.number,
 case when ${revision}::uuid is not null then h.body end body,
 case when ${revision}::uuid is not null then h.alt end alt,
 u.name actor,
 coalesce((select jsonb_object_agg(state,total) from
   (select state,count(*) total from notices where purpose=h.kind and target=h.revision group by state) counts),'{}') counts,
 case when ${revision}::uuid is not null then coalesce((
   select jsonb_agg(jsonb_build_object('id',n.id,'state',n.state,'events',
     (select jsonb_agg(jsonb_build_object('state',d.state,'at',d.at) order by d.at nulls first)
      from editorial_dispatch d where d.notice=n.id)) order by n.id)
   from notices n where n.purpose=h.kind and n.target=h.revision
 ),'[]') else '[]'::jsonb end deliveries
 from editorial_history h join users u on u.id=h.author
 where (${entity}::uuid is null or h.entity=${entity}) and (${revision}::uuid is null or h.revision=${revision})
 and (${before}::uuid is null or (h.published,h.revision)<(select published,revision from editorial_history where revision=${before}))
 order by h.published desc,h.revision desc limit 21`
  if ((before || revision) && !rows.length) error(404)
  const detail = !!revision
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
