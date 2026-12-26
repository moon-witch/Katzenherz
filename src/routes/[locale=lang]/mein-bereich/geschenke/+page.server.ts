import { env } from '$env/dynamic/private'
import { member } from '$lib/server/auth/member'
import { invitation, replace } from '$lib/server/payments/gifts'
import { error, redirect } from '@sveltejs/kit'
import type { Card } from '$lib/donations/gifts'
import { z } from 'zod'
import type { Actions, PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals }) => {
  const user = member(locals)
  const rows = await locals.db.$client<
    (Card & {
      id: string
      generation: string
      delivery: 'personal' | 'queued' | 'accepted' | 'sending' | 'suppressed' | 'uncertain'
      claimed: boolean
      expired: boolean
      currency: string
      rappen: number
      replaceable: boolean
    })[]
  >`select o.id,o.currency,a.name,p.photo,g.sender,g.recipient,g.message,g."startDay"::text as start,g.months,g.generation,g.delivery,g.claimed is not null as claimed,
(now() at time zone 'Europe/Zurich')::date>=g."endDay" as expired,o.rappen,(g.digest is not null and g.claimed is null and not a.memorial and g.delivery<>'sending' and (now() at time zone 'Europe/Zurich')::date<g."endDay") as replaceable
from gifts g join payment_orders o on o.id=g.contract join animals a on o.animal=a.id left join profiles p on p."animalId"=a.id and p.current and a.listed and p."publishedAt" is not null
where o.payer=${user} and o.status='paid' and g.issued is not null order by g.issued desc`
  return {
    items: rows.map((g) => ({
      ...g,
      link:
        g.replaceable && g.delivery === 'personal'
          ? locals.origin +
            '/' +
            locals.locale +
            '/einladung/' +
            g.id +
            '#' +
            invitation(g.id, g.generation, env.BETTER_AUTH_SECRET)
          : null,
    })),
  }
}
export const actions = {
  default: async ({ locals, request, url }) => {
    const f = await request.formData()
    const id = z.uuid().safeParse(f.get('id')).data ?? error(400)
    const version = z.uuid().safeParse(f.get('generation')).data ?? error(400)
    if (!f.has('confirm')) error(400)
    if (!(await replace(locals.db.$client, member(locals), id, version, env.BETTER_AUTH_SECRET)))
      error(409)
    redirect(303, url.pathname)
  },
} satisfies Actions
