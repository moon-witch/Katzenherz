import { member } from '$lib/server/giving'
import { isLocale } from '$lib/i18n'
import { error, redirect } from '@sveltejs/kit'
import type { PageServerLoad, Actions } from './$types'
export const load: PageServerLoad = async ({ locals }) => {
  const [preferences] = await locals.db.$client<
    { shared: boolean; personal: boolean; locale: string }[]
  >`select shared,personal,locale from preferences where member=${member(locals)}`
  return { preferences: preferences ?? { shared: true, personal: true, locale: locals.locale } }
}
export const actions = {
  default: async ({ locals, request, url }) => {
    const fields = await request.formData()
    const locale = String(fields.get('language'))
    if (!isLocale(locale)) error(400)
    await locals.db
      .$client`insert into preferences(member,shared,personal,locale) values(${member(locals)},${fields.has('shared')},${fields.has('personal')},${locale})
 on conflict(member) do update set shared=excluded.shared,personal=excluded.personal,locale=excluded.locale,version=gen_random_uuid()`
    redirect(303, url.pathname + '?saved=1')
  },
} satisfies Actions
