import { error, fail, isHttpError, redirect } from '@sveltejs/kit'
import { member } from '$lib/server/auth/member'
import { ask, id, history, message, conversations } from '$lib/server/supporters/questions'
import { limit } from '$lib/server/auth/editor'
import type { Actions, PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals, params }) => {
  const owner = member(locals),
    animal = params.animalId === 'kontakt' ? null : id(params.animalId),
    sql = locals.db.$client
  const thread = params.threadId ? id(params.threadId) : null
  const [cat] = animal
    ? await sql<
        {
          name: string | null
          location: string
          photo: string | null
          alt: string | null
          eligible: boolean
          active: boolean
        }[]
      >`
 select a.name,l.name location,p.photo,p.alt,not a.memorial and has_access(${owner},a.id,null,now()) eligible,has_access(${owner},a.id,null,now()) active
 from animals a join locations l on l.id=a."locationId" left join profiles p on p."animalId"=a.id and p.current and p.rights and a.listed and p."publishedAt" is not null where a.id=${animal}`
    : [
        {
          name: null,
          location: 'KatzenHerz',
          photo: null,
          alt: null,
          eligible: false,
          active: false,
        },
      ]
  const items = (await conversations(sql, owner, animal)).filter((item) => item.animal === animal)
  if (!animal && !thread) error(404)
  if (!thread && cat && !cat.eligible && items.length)
    redirect(303, locals.prefix + '/mein-bereich/fragen')
  if (!thread && cat?.eligible)
    redirect(303, locals.prefix + '/mein-bereich/katzen/' + animal + '?compose=1#updates')
  const selected = items.find((item) => item.id === thread)
  if (!cat || (!cat.eligible && !items.length) || (thread && !selected)) error(404)
  return {
    animal,
    topic: selected?.topic,
    cat,
    items,
    thread,
    closed: !!selected?.closed,
    entries: thread ? await history(sql, owner, animal, thread) : [],
    key: crypto.randomUUID(),
  }
}
export const actions = {
  default: async ({ locals, params, request }) => {
    const owner = member(locals),
      animal = params.animalId === 'kontakt' ? null : id(params.animalId),
      sql = locals.db.$client
    const fields = await request.formData()
    if (fields.has('read') && params.threadId) {
      await sql`update questions set "readVersion"=version where id=${id(params.threadId)} and asker=${owner} and version=${id(fields.get('read'))} and "readVersion" is distinct from version`
      return { invalid: false, read: true }
    }
    const body = message.safeParse(fields.get('message'))
    if (!body.success) return fail(422, { invalid: true })
    if ((await limit(sql, 'question', owner, 30, 600)).blocked) error(429)
    let thread: string
    try {
      thread = await ask(
        sql,
        owner,
        animal,
        locals.locale,
        params.threadId ? id(params.threadId) : null,
        id(fields.get('key')),
        body.data,
      )
    } catch (e) {
      if (isHttpError(e) && e.status === 409) return fail(409, { invalid: false })
      throw e
    }
    redirect(303, locals.prefix + '/mein-bereich/fragen/' + (animal ?? 'kontakt') + '/' + thread)
  },
} satisfies Actions
