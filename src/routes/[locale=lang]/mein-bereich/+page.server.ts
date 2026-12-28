import { acceptDirect } from '$lib/server/supporters/direct'
export const actions = { connect: acceptDirect }
import { error } from '@sveltejs/kit'
import { visible } from '$lib/server/supporters/updates'

import { results } from '$lib/server/content/campaigns'
import { publishedSelection } from '$lib/server/kai/routine'
import { catalogue } from '$lib/server/catalogue'
import { overview } from '$lib/server/payments/giving'

import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals, url }) => {
  const sql = locals.db.$client
  const [info, campaigns, pin, saved] = await Promise.all([
    overview({ locals }),
    results(sql),
    publishedSelection(sql),
    catalogue(locals, { savedOnly: true, limit: 3 }),
  ])
  // Keep old filtered dashboard bookmarks scoped to their original account.
  const cats = url.searchParams.getAll('cat')
  if (cats.length > 1) error(400)
  if (cats.length && !info.cats.some((cat) => cat.id === cats[0])) error(404)
  if (url.searchParams.has('older') || url.searchParams.has('newer'))
    await visible(locals, { animal: cats[0], search: url.searchParams })
  const featured =
    campaigns.find((c) => c.open && c.id === pin?.selection.campaign) ??
    campaigns.find((c) => c.open)
  const amounts = Map.groupBy(info.participation, (row) => row.campaign)
  return {
    ...info,
    saved,
    campaigns: campaigns
      .filter((c) => c === featured || amounts.has(c.id))
      .sort((a, b) => Number(b === featured) - Number(a === featured))
      .map((c) => ({ ...c, featured: c === featured, donated: amounts.get(c.id) })),
  }
}
