import { z } from 'zod'
import { error, redirect, fail } from '@sveltejs/kit'
import { claim, digest } from '$lib/server/payments/gifts'
import { member } from '$lib/server/auth/member'
import type { Card } from '$lib/donations/gifts'
import type { Actions, PageServerLoad } from './$types'
const parse = (raw: string) => z.uuid().safeParse(raw).data ?? error(404)
const key = (id: string) => 'kh-invite-' + id
export const load: PageServerLoad = async ({ locals, params, cookies }) => {
  const id = parse(params.token)
  const token = cookies.get(key(id))
  if (!token) return { id, card: null }
  const [card] = await locals.db.$client<
    (Card & { scheduled: boolean })[]
  >`select a.name,p.photo,g.design,g.sender,g.recipient,g.message,g."startDay"::text as start,g.months,g.email is not null as scheduled
from gifts g join payment_orders o on o.id=g.contract join animals a on o.animal=a.id left join profiles p on p."animalId"=a.id and p.current and a.listed and p."publishedAt" is not null
where g.contract=${id} and g.digest=${digest(token)} and g.claimed is null and o.status='paid' and not a.memorial and (now() at time zone 'Europe/Zurich')::date<g."endDay"`
  return { id, card: card ?? null }
}
export const actions = {
  open: async ({ params, request, cookies, url }) => {
    const id = parse(params.token)
    const f = await request.formData()
    const token =
      z
        .string()
        .regex(/^[A-Za-z0-9_-]{43}$/)
        .safeParse(f.get('code')).data ?? error(400)
    cookies.set(key(id), token, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: url.protocol === 'https:',
      maxAge: 900,
    })
    redirect(303, url.pathname)
  },
  accept: async ({ params, locals, cookies, request }) => {
    const id = parse(params.token)
    const user = member(locals)
    const f = await request.formData()
    const token = cookies.get(key(id))
    if (!token || f.get('confirm') !== 'yes' || !(await claim(locals.db.$client, user, id, token)))
      return fail(409, { invalid: true })
    cookies.delete(key(id), { path: '/' })
    redirect(303, locals.prefix + '/mein-bereich/patenschaften')
  },
} satisfies Actions
