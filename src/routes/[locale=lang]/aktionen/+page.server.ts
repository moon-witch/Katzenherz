import { results } from '$lib/server/campaigns'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals }) => ({
  campaigns: await results(locals.db.$client).catch(() => null),
})
