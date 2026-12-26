import { error } from '@sveltejs/kit'
import { searchInput } from '$lib/kai/operations'
import { kaiSearch } from '$lib/server/kai/operations'
import { searchCats } from '$lib/server/supporters/audience'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals, url }) => {
  const q = url.searchParams
  const input =
    searchInput.safeParse({
      region: q.get('region') ?? 'crete',
      below: Number(q.get('below') ?? 3),
      offset: Number(q.get('offset')),
    }).data ?? error(400)
  const kai = q.get('kai') === '1'
  const result = await (kai ? kaiSearch : searchCats)(locals, input)
  return { ...input, ...result, kai }
}
