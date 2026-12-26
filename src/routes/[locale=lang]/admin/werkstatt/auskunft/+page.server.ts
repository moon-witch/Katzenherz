import { withKai } from '$lib/server/kai/operations'
import { pending } from '$lib/server/kai/reviewTools'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals }) => ({
  summary: await withKai(locals, (client) => pending.call(client, {})),
})
