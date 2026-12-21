import { account } from '$lib/server/giving'
import { visible } from '$lib/server/updates'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals }) => ({
  ...(await account({ locals })),
  posts: (await visible(locals)).slice(0, 5),
})
