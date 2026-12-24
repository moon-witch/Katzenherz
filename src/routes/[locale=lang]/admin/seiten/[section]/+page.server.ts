import { env } from '$env/dynamic/private'
import { error, redirect, fail, isHttpError } from '@sveltejs/kit'
import { rememberChat } from '$lib/server/auth/launch'
import { isLocale } from '$lib/i18n'
import { changePage, pageKey, workspace } from '$lib/server/content/pages'
import type { Actions, PageServerLoad, RequestEvent } from './$types'
export const load: PageServerLoad = async ({ locals, params, url, cookies }) => {
  const state = await workspace(locals, pageKey(params.section))
  const lang = url.searchParams.get('lang') ?? state.draft?.language ?? 'de'
  if (!isLocale(lang)) error(400)
  rememberChat(locals, cookies, state.section, lang)
  return {
    ...state,
    lang,
    targeted: url.searchParams.has('translate'),
    writing: Boolean(env.OPENAI_API_KEY),
  }
}
function action(step: Parameters<typeof changePage>[3]) {
  return async ({ locals, params, request }: RequestEvent) => {
    const section = pageKey(params.section)
    const form = await request.formData()
    try {
      await changePage(locals, section, form, step)
    } catch (e) {
      if (!isHttpError(e, 422) && !isHttpError(e, 409)) throw e
      return fail(e.status, {
        problem:
          e.status === 409
            ? 'Die Version ist veraltet. Bitte neu laden.'
            : 'Änderung und Freigaben prüfen.',
      })
    }
    const path = locals.prefix
    redirect(
      303,
      step === 'publish'
        ? path + (section === 'arbeit' ? (path ? '#arbeit' : '/#arbeit') : '/' + section)
        : path + '/admin/seiten/' + section,
    )
  }
}
export const actions = {
  propose: action('propose'),
  discard: action('discard'),
  review: action('review'),
  publish: action('publish'),
} satisfies Actions
