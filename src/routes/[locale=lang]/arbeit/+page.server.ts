import { redirect } from '@sveltejs/kit'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = ({ locals, url }) =>
  redirect(307, (locals.prefix || '/') + url.search + '#arbeit')
