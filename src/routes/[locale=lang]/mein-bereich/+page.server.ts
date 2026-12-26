import { acceptDirect } from '$lib/server/supporters/direct'
export const actions = { connect: acceptDirect }
import { error } from '@sveltejs/kit'
import { conversations } from '$lib/server/supporters/questions'
import { catalogue } from '$lib/server/catalogue'
import { account } from '$lib/server/payments/giving'
import { visible } from '$lib/server/supporters/updates'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals, url }) => {
  const info = await account({ locals })
  const filters = url.searchParams.getAll('cat')
  if (filters.length > 1) error(400)
  const selected = filters.length
    ? (info.cats.find((c) => c.id === filters[0]) ?? error(404))
    : undefined
  const { posts } = await visible(locals, { animal: selected?.id, search: url.searchParams })
  const [last] = posts
  const threads = await conversations(locals.db.$client, locals.member!)
  const [gift] = await locals.db
    .$client`select 1 from gifts g join payment_orders o on o.id=g.contract where o.payer=${locals.member} limit 1`
  return {
    ...info,
    displayName: (
      await locals.db.$client<{ name: string }[]>`select name from users where id=${locals.member}`
    )[0].name,
    selected: selected ?? info.cats.find((c) => c.id === last?.animal) ?? info.cats[0],
    post: last,
    reply: threads.find((q) => q.answered),
    gift: !!gift,
    saved: await catalogue(locals, { savedOnly: true, limit: 3 }),
  }
}
