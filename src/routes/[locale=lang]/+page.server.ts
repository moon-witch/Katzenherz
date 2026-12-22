import { catalogue, featured, toggle } from '$lib/server/catalogue'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals }) => ({
  deck: featured(await catalogue(locals)),
})
export const actions = { default: toggle }
