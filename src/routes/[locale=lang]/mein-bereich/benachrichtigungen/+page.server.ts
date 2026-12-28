import { redirect } from '@sveltejs/kit'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = ({ locals }) =>
  redirect(303, locals.prefix + '/mein-bereich/konto?notifications=1')
