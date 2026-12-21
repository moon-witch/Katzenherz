import { catalogue, toggle } from '$lib/server/catalogue'
import { error } from '@sveltejs/kit'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals, params }) => ({
  cat: (await catalogue(locals)).find((c) => c.id === params.id) ?? error(404),
})
export const actions = { default: toggle }
