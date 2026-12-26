import { acceptDirect } from '$lib/server/supporters/direct'
export const actions = { connect: acceptDirect }
import { error } from '@sveltejs/kit'
import { conversations } from '$lib/server/supporters/questions'
import { catalogue } from '$lib/server/catalogue'
import { overview } from '$lib/server/payments/giving'
import { visible } from '$lib/server/supporters/updates'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals, url }) => {
  const info = await overview({ locals })
  const filters = url.searchParams.getAll('cat')
  if (filters.length > 1) error(400)
  const selected = filters.length
    ? (info.cats.find((c) => c.id === filters[0]) ?? error(404))
    : undefined
  const { posts } = await visible(locals, { animal: selected?.id, search: url.searchParams })
  const [last] = posts
  const threads = await conversations(locals.db.$client, locals.member!)
  return {
    ...info,
    selected: selected ?? info.cats.find((c) => c.id === last?.animal) ?? info.cats[0],
    post: last,
    reply: threads.find((q) => q.answered),

    saved: await catalogue(locals, { savedOnly: true, limit: 3 }),
  }
}
