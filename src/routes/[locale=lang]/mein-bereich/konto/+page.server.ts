import { rememberLanguage } from '$lib/server/auth/language'
import { member } from '$lib/server/payments/giving'
import { isLocale } from '$lib/i18n'
import { fail, redirect } from '@sveltejs/kit'
import type { Actions, PageServerLoad } from './$types'

export const load: PageServerLoad = async ({ locals, url }) => {
  const id = member(locals)
  const [profile] = await locals.db.$client<
    { email: string; name: string; websiteLocale: string | null }[]
  >`select email,name,"websiteLocale" from users where id=${id}`
  return { profile, saved: url.searchParams.has('saved') }
}
export const actions = {
  default: async ({ locals, request, cookies, url }) => {
    const id = member(locals)
    const fields = await request.formData()
    const name = String(fields.get('displayName') ?? '').trim()
    const language = String(fields.get('language'))
    if (!name || name.length > 60 || !isLocale(language)) return fail(400, { name, language })
    try {
      await locals.db
        .$client`update users set name=${name},"websiteLocale"=${language},"updatedAt"=now() where id=${id}`
    } catch {
      return fail(503, { name, language })
    }
    if (!locals.prefix) rememberLanguage(cookies, url, language)
    redirect(303, (locals.prefix ? '/' + language : '') + '/mein-bereich/konto?saved=1')
  },
} satisfies Actions
