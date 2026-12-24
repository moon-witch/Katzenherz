import { uuid, visible } from '$lib/server/supporters/updates'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ params, locals }) => ({
  ...(await visible(locals, { post: uuid(params.entryId) })),
})
