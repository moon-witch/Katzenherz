import { account } from '$lib/server/giving'
import { visible } from '$lib/server/updates'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals, url }) => ({
  ...(await account({ locals })),
  ...(await visible(locals, { search: url.searchParams })),
})
