import { acceptDirect } from '$lib/server/supporters/direct'
export const actions = { connect: acceptDirect }
import { error } from '@sveltejs/kit'

import { results } from '$lib/server/content/campaigns'
import { published } from '$lib/server/content/stories'
import { catalogue } from '$lib/server/catalogue'
import { overview } from '$lib/server/payments/giving'
import { visible } from '$lib/server/supporters/updates'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals, url }) => {
  const [info, campaigns, story] = await Promise.all([
    overview({ locals }),
    results(locals.db.$client),
    published(locals.db.$client),
  ])
  const filters = url.searchParams.getAll('cat')
  if (filters.length > 1) error(400)
  const selected = filters.length
    ? (info.cats.find((c) => c.id === filters[0]) ?? error(404))
    : undefined
  const { posts } = await visible(locals, { animal: selected?.id, search: url.searchParams })
  const [last] = posts

  return {
    ...info,
    story,
    campaigns: campaigns.slice(0, 3),

    post: last,

    saved: await catalogue(locals, { savedOnly: true, limit: 3 }),
  }
}
