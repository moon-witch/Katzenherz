import { resolveAnswer } from '$lib/server/supporters/questions'
import { error, fail, isHttpError, redirect } from '@sveltejs/kit'
import { member } from '$lib/server/auth/member'
import { ask, id, history, message, conversations } from '$lib/server/supporters/questions'
import { limit } from '$lib/server/auth/editor'
import type { Actions, PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals, params }) => {
  const owner = member(locals),
    animal = params.animalId === 'kontakt' ? null : id(params.animalId),
    sql = locals.db.$client
  const thread = id(params.threadId)
  const [cat] = animal
    ? await sql<
        {
          name: string | null
          location: string
          photo: string | null
          alt: string | null
        }[]
      >`
 select a.name,l.name location,p.photo,p.alt
 from animals a join locations l on l.id=a."locationId" left join profiles p on p."animalId"=a.id and p.current and p.rights and a.listed and p."publishedAt" is not null where a.id=${animal}`
    : [
        {
          name: null,
          location: 'KatzenHerz',
          photo: null,
          alt: null,
        },
      ]
  const items = (await conversations(sql, owner, animal)).filter((item) => item.animal === animal)
  const selected = items.find((item) => item.id === thread)
  if (!cat || !selected) error(404)
  return {
    animal,
    topic: selected.topic,
    certificateYear: selected.certificateYear,
    cat,
    items,
    thread,
    closed: !!selected.closed,
    entries: await history(sql, owner, animal, thread),
    key: crypto.randomUUID(),
  }
}
export const actions = {
  default: async ({ locals, params, request }) => {
    const owner = member(locals),
      animal = params.animalId === 'kontakt' ? null : id(params.animalId),
      sql = locals.db.$client
    const fields = await request.formData()
    if (fields.has('resolve')) {
      if (
        !(await resolveAnswer(sql, owner, animal, id(params.threadId), id(fields.get('resolve'))))
      )
        return fail(409, { invalid: false })
      return { invalid: false, resolved: true }
    }
    if (fields.has('read')) {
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
        id(params.threadId),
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
