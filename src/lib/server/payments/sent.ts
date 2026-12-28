import { env } from '$env/dynamic/private'
import { member } from '$lib/server/auth/member'
import { invitation } from '$lib/server/payments/gifts'

import type { Card } from '$lib/donations/gifts'
export async function sentGifts(locals: App.Locals) {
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
  >`select o.id,o.currency,a.name,p.photo,g.design,g.sender,g.recipient,g.message,g."startDay"::text as start,g.months,g.generation,g.delivery,g.claimed is not null as claimed,
(now() at time zone 'Europe/Zurich')::date>=g."endDay" as expired,o.rappen,(g.digest is not null and g.claimed is null and not a.memorial and g.delivery<>'sending' and (now() at time zone 'Europe/Zurich')::date<g."endDay") as replaceable
from gifts g join payment_orders o on o.id=g.contract join animals a on o.animal=a.id left join profiles p on p."animalId"=a.id and p.current and a.listed and p."publishedAt" is not null
where o.payer=${user} and o.status='paid' and g.issued is not null order by g.issued desc`
  return rows.map((g) => ({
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
  }))
}
