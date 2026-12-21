import { uuid, visible } from '$lib/server/updates'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ params, locals }) => ({
  posts: await visible(locals, null, uuid(params.entryId)),
})
