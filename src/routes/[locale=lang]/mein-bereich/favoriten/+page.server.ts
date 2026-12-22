import { catalogue, toggle } from '$lib/server/catalogue'
import { redirect } from '@sveltejs/kit'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals }) => {
  if (!locals.member) redirect(303, '/' + locals.locale + '/anmelden?next=favoriten')
  return { cats: await catalogue(locals, { savedOnly: true }) }
}
export const actions = { default: toggle }
