import { redirect } from '@sveltejs/kit'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = ({ locals, url }) =>
  redirect(303, locals.prefix + '/mein-bereich/zahlungen' + url.search + '#verlauf')
