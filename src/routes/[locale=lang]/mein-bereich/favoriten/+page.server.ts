import { catalogue, toggle } from '$lib/server/catalogue'
import { redirect } from '@sveltejs/kit'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ depends, locals }) => {
  depends('member:favourites')
  if (!locals.member) redirect(303, locals.prefix + '/anmelden?next=favoriten')
  return { cats: await catalogue(locals, { savedOnly: true }) }
}
export const actions = { default: toggle }
