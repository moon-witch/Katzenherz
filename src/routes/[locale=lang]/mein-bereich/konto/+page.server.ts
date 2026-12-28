import { recognitionSettings } from '$lib/server/payments/sponsorship'
import { preferences, readPreferences, savePreferences } from '$lib/server/supporters/preferences'
import { rememberLanguage } from '$lib/server/auth/language'
import { member } from '$lib/server/auth/member'
import { isLocale } from '$lib/i18n'
import { fail, redirect } from '@sveltejs/kit'
import type { Actions, PageServerLoad } from './$types'

export const load: PageServerLoad = async ({ locals, url }) => {
  const id = member(locals)
  const [profile] = await locals.db.$client<
    { email: string; name: string; websiteLocale: string | null }[]
  >`select email,name,"websiteLocale" from users where id=${id}`
  return {
    profile,
    credits: await recognitionSettings(locals.db.$client, id),
    emailChanged: url.searchParams.has('emailChanged'),
    preferences: await preferences(locals.db.$client, id, locals.locale),
    saved: url.searchParams.has('saved'),
  }
}
export const actions = {
  default: async ({ locals, request, cookies, url }) => {
    const id = member(locals)
    const fields = await request.formData()
    const name = String(fields.get('displayName') ?? '').trim()
    const language = String(fields.get('language'))
    const settings = readPreferences(fields, 'emailLanguage')
    const values = { name, language, settings, conflict: false }
    if (
      !settings ||
      (!name && fields.get('displayName') !== '') ||
      name.length > 60 ||
      !isLocale(language)
    )
      return fail(400, values)
    try {
      const saved = await locals.db.$client.begin(async (tx) => {
        const [profile] = await tx`select name from users where id=${id} for update`
        if (!name && profile.name) return 'invalid'
        if (!(await savePreferences(tx, id, settings, String(fields.get('version')))))
          return 'conflict'
        await tx`update users set name=${name},"websiteLocale"=${language},"updatedAt"=now() where id=${id}`
        return 'saved'
      })
      if (saved === 'conflict') return fail(409, { ...values, settings: null, conflict: true })
      if (saved !== 'saved') return fail(400, values)
    } catch {
      return fail(503, values)
    }
    if (!locals.prefix) rememberLanguage(cookies, url, language)
    redirect(303, (locals.prefix ? '/' + language : '') + '/mein-bereich/konto?saved=1')
  },
} satisfies Actions
