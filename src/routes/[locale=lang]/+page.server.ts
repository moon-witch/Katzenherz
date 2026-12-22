import { catalogue, featured, toggle } from '$lib/server/catalogue'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals }) => ({
  deck: featured(await catalogue(locals, { featured: true, limit: 3 })),
})
export const actions = { default: toggle }
