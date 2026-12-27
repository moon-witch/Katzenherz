import { error, fail, redirect } from '@sveltejs/kit'
import { filters } from '$lib/editorial/activity'
import { readActivity, type Activity } from '$lib/server/kai/activity'
import { z } from 'zod'
import { restoreContent } from '$lib/server/content/history'
import { Conflict, restoreProfile } from '$lib/server/animals/publication'
import type { Actions, PageServerLoad } from './$types'

type Entry = {
  kind: 'profile' | 'update' | 'answer' | 'memorial' | 'story' | 'campaign'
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
    before = param('before'),
    event = param('event')
  let revision = param('revision')
  const mine = !!event || url.searchParams.get('view') === 'activity'
  const kind = url.searchParams.get('kind')
  if (kind && !Object.hasOwn(filters, kind)) error(400)
  if ((mine && (entity || revision || kind)) || (event && before)) error(400)
  let events: Activity[] = []
  if (mine) {
    events = await readActivity(locals, 21, { event, before })
    if ((event || before) && !events.length) error(404)
    revision = event ? events[0].revision : null
  }
  const subject = event ? events[0] : null
  const activities = events.slice(0, 20)
  if (mine && !revision)
    return {
      items: [] as Entry[],
      more: events.length > 20,
      detail: !!event,
      changes: null,
      entity,
      before,
      activities,
      mine,
      subject,
      kind,
    }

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
 from release_history h join users u on u.id=h.author
 where (${kind}::text is null or h.kind=${kind} or (${kind}='private' and h.kind in ('answer','update')))
 and (${entity}::uuid is null or h.entity=${entity}) and (${revision}::uuid is null or h.revision=${revision})
 and (${before}::uuid is null or (h.published,h.revision)<(select published,revision from release_history where revision=${before}))
 order by h.published desc,h.revision desc limit 21`
  if ((before || revision) && !rows.length) error(404)
  const detail = !!revision
  const previous = rows[0]?.previous
  let changes: string[] | null = null
  if (revision && previous) {
    const kind = rows[0].kind
    const snapshots =
      kind === 'profile'
        ? sql`select revision,content||jsonb_build_object('photo',asset) fields from profile_publications`
        : kind === 'story'
          ? sql`select version revision,content||jsonb_build_object('photo',photo,'campaign',campaign) fields from kai_stories where published is not null`
          : sql`select version revision,content||jsonb_build_object('photo',photo,'target',target,'closes',closes) fields from kai_campaigns where published is not null`
    const [diff] = await sql<{ keys: string[] }[]>`with snapshots as (${snapshots})
    select array(select key from jsonb_object_keys(a.fields||b.fields) key
    where a.fields->key is distinct from b.fields->key order by key) keys
    from snapshots a,snapshots b where a.revision=${revision} and b.revision=${previous}`
    changes = diff?.keys ?? null
  }
  return {
    activities,
    mine,
    subject,
    kind,
    items: Array.from(rows.slice(0, 20)),
    more: rows.length > 20,
    detail,
    changes,
    entity,
    before,
  }
}
export const actions = {
  restore: async ({ locals, request }) => {
    const fields = await request.formData()
    const id = uuid(fields.get('entity')),
      base = uuid(fields.get('base')),
      revision = uuid(fields.get('revision'))
    const kind =
      z.enum(['profile', 'story', 'campaign']).safeParse(fields.get('kind')).data ?? error(400)
    const paths = { profile: 'katzen', story: 'inhalte', campaign: 'aktionen' }
    try {
      if (kind === 'profile') await restoreProfile(locals, id, base, revision)
      else await restoreContent(locals, kind, id, base, revision)
    } catch (e) {
      if (e instanceof Conflict)
        return fail(409, {
          problem:
            'Die Fassung ist veraltet, gesperrt oder bereits in Bearbeitung. Bitte den Verlauf neu laden.',
        })
      throw e
    }
    redirect(303, locals.prefix + '/admin/' + paths[kind] + '/' + id)
  },
} satisfies Actions
