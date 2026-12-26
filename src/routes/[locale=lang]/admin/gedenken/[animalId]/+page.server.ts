import { withKai } from '$lib/server/kai/operations'
import { farewell } from '$lib/server/kai/relationshipTools'
import { error, fail, redirect } from '@sveltejs/kit'
import { z } from 'zod'
import { requireEditor } from '$lib/server/auth/editor'
import { stop } from '$lib/server/animals/farewell'
import type { Actions, PageServerLoad } from './$types'
const uuid = (id: unknown) => z.uuid().safeParse(id).data ?? error(404)
export const load: PageServerLoad = async ({ locals, params, url }) => {
  const animal = uuid(params.animalId)
  const sql = locals.db.$client
  const [cat] = await sql<
    {
      name: string | null
      location: string
      died: string | null
      today: string
      ready: boolean
      photo: string | null
      alt: string | null
      published: boolean
      listed: boolean
    }[]
  >`
 select a.name,l.name location,f.died::text,(now() at time zone 'Europe/Zurich')::date::text today,
 exists(select from memorials where animal=a.id and published is not null) as published,farewell_ready(a.id) ready,p.photo,p.alt,a.listed from animals a join locations l on a."locationId"=l.id
 left join profiles p on p."animalId"=a.id and p.current and p.rights and p."publishedAt" is not null
 left join farewells f on a.id=f.animal where a.id=${animal} and (not a.memorial or f.animal is not null)`
  if (!cat) error(404)
  const agreements = await sql<
    {
      contract: string
      method: string
      state: string
      failure: string | null
      due: string
      attempts: number
    }[]
  >`
 select m.contract,o.method,m.state,j.failure,j.due,j.attempts from payment_orders o join mandates m on m.contract=o.id
 left join jobs j on j.operation='stop:'||m.contract where o.animal=${animal} order by o.created`
  const tasks = await sql<
    {
      id: string
      contract: string
      kind: string
      contact: string | null
      resolution: string | null
      completed: string | null
      editor: string | null
      start: string | null
      last: string | null
      rappen: number
      reason: string | null
    }[]
  >`
 select t.id,coalesce(t.contract,t.direct_relationship) as contract,t.kind,t.contact,t.resolution,t.completed,u.email as editor,g."startDay"::text as start,(g."endDay"-1)::text as last,coalesce(o.rappen,0) as rappen,c.reason
 from followups t left join payment_orders o on o.id=t.contract left join gifts g on g.contract=o.id
 left join users u on t.actor=u.id left join payment_cases c on t.kind='case:'||c.event
 where t.animal=${animal} order by o.created,t.kind`
  const pending = await sql<
    { id: string }[]
  >`select distinct o.id from payment_events e join payment_orders o on e.intent=o.id where o.animal=${animal} and e.processed is null`
  return {
    animal,
    cat,
    plan:
      !cat.died && url.searchParams.has('_card')
        ? await withKai(locals, (c) => farewell.call(c, { animal, day: cat.today })).catch(
            () => null,
          )
        : null,
    agreements: Array.from(agreements),
    tasks: Array.from(tasks),
    pending: Array.from(pending),
    confirm: url.searchParams.get('step') === 'confirm',
  }
}
export const actions = {
  record: async ({ locals, params, request, url }) => {
    const id = uuid(params.animalId)
    const fields = await request.formData()
    const location = String(fields.get('location') ?? '').trim()
    const date = z.iso.date().safeParse(fields.get('died'))
    if (
      !location ||
      !date.success ||
      fields.get('confirm') !== 'stop' ||
      fields.get('identity') !== id.slice(-8)
    )
      return fail(400, { problem: 'Standort, Datum, Bestätigung und Kennung prüfen.' })
    const changed = await locals.db.$client.begin(async (tx) => {
      const actor = await requireEditor(tx, locals)
      const [match] =
        await tx`select a.id from animals a join locations l on a."locationId"=l.id where a.id=${id} and lower(l.name)=lower(${location}) for update of a`
      if (!match) return null
      return stop(tx, id, actor, date.data, locals.requestId)
    })
    if (changed === null)
      return fail(409, {
        problem:
          'Der Standort stimmt nicht mit dem Profil überein. Bitte prüfe die Katze und ihren Standort.',
      })
    if (!changed)
      return fail(409, {
        problem: 'Datum oder Status prüfen. Der Fall wurde nicht erneut erfasst.',
      })
    redirect(303, url.pathname)
  },
  retry: async ({ locals, params, request, url }) => {
    const animal = uuid(params.animalId)
    const id = uuid((await request.formData()).get('contract'))
    await locals.db.$client.begin(async (tx) => {
      const actor = await requireEditor(tx, locals)
      const [job] = await tx`update jobs j set attempts=0,due=now(),failure=null,lease=null
 from mandates m join payment_orders o on o.id=m.contract
 where o.animal=${animal} and m.contract=${id} and m.state='cancelling' and j.operation='stop:'||m.contract
 and j.done is null and (j.lease is null or j.due<=now()) returning j.id`
      if (!job) error(409)
      await tx`insert into audit(actor,action,target,request) values(${actor},'retry-cancellation',${id},${locals.requestId})`
    })
    redirect(303, url.pathname)
  },
  complete: async ({ locals, params, request, url }) => {
    const animal = uuid(params.animalId)
    const fields = await request.formData()
    const id = uuid(fields.get('task'))
    const resolution = z.string().trim().min(1).max(500).safeParse(fields.get('resolution'))
    if (!resolution.success || fields.get('confirm') !== 'done')
      return fail(400, { problem: 'Bitte Ergebnis dokumentieren und bestätigen.' })
    await locals.db.$client.begin(async (tx) => {
      const actor = await requireEditor(tx, locals)
      const [item] =
        await tx`update followups set resolution=${resolution.data},actor=${actor},completed=now()
 where id=${id} and animal=${animal} and completed is null returning kind`
      if (!item) error(409)
      await tx`insert into audit(actor,action,target,request) values(${actor},'followup-completed',${id},${locals.requestId})`
    })
    redirect(303, url.pathname)
  },
} satisfies Actions
