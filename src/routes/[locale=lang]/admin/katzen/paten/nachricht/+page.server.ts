import { error } from '@sveltejs/kit'
import { previewInput } from '$lib/kai/operations'
import { kaiPreview } from '$lib/server/kai/operations'
import { previewSponsors } from '$lib/server/supporters/audience'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals, url, parent }) => {
  const q = url.searchParams,
    kai = q.get('kai') === '1'
  const animal = q.get('animal')
  if (!animal) {
    const { roster } = await parent()
    const name = q.get('name')?.trim().toLowerCase()
    return { choices: roster.filter((c) => c.name.toLowerCase() === name), kai, preview: null }
  }
  const input = previewInput.safeParse({ animal }).data ?? error(400)
  return { choices: [], kai, preview: await (kai ? kaiPreview : previewSponsors)(locals, input) }
}
