import { redirect } from '@sveltejs/kit'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = ({ locals, cookies }) => {
  const lang = cookies.get('kh-locale')
  const locale = ['de', 'de-CH', 'en', 'el'].find((l) => l === lang) ?? 'de'
  redirect(307, '/' + locale + (locals.editor ? '/admin' : ''))
}
