import { redirect } from '@sveltejs/kit'
import { isLocale } from '$lib/i18n'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = ({ cookies }) => {
  const locale = cookies.get('kh-locale') ?? ''
  redirect(307, '/' + (isLocale(locale) ? locale : 'de'))
}
