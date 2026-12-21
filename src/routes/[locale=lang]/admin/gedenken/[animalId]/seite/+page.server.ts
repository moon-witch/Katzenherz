import { animalId, source, latest, change } from '$lib/server/memorial'
import { error, fail, isHttpError, redirect } from '@sveltejs/kit'
import { isLocale } from '$lib/i18n'
import type { PageServerLoad, Actions } from './$types'
export const load: PageServerLoad = async ({ locals, params, url }) => {
  const id = animalId(params.animalId)
  const sql = locals.db.$client
  const cat = await source(sql, id)
  const draft = await latest(sql, id)
  if (draft?.published) redirect(303, '/' + locals.locale + '/erinnerung/' + id)
  if (!cat.ready) error(409)
  const step = url.searchParams.get('step')
  const lang = url.searchParams.get('lang') ?? 'de'
  return {
    id,
    cat,
    draft,
    lang: isLocale(lang) ? lang : ('de' as const),
    step:
      draft && draft.author === locals.editor && step === 'review'
        ? 'review'
        : draft?.approval && draft.author === locals.editor && step === 'preview'
          ? 'preview'
          : 'edit',
  }
}
function action(step: 'save' | 'review' | 'publish'): Actions[string] {
  return async ({ locals, params, request, url }) => {
    const id = animalId(params.animalId)
    try {
      await change(locals, id, await request.formData(), step)
    } catch (e) {
      if (isHttpError(e) && [409, 422].includes(e.status))
        return fail(e.status, {
          problem:
            e.status === 409
              ? 'Stand geändert. Bitte Fall und Entwurf erneut prüfen.'
              : 'Text, Bildrechte, Alternativtexte und Sprachen prüfen.',
        })
      throw e
    }
    redirect(
      303,
      step === 'publish'
        ? '/' + locals.locale + '/erinnerung/' + id
        : url.pathname + '?step=' + (step === 'save' ? 'review' : 'preview'),
    )
  }
}
export const actions = {
  save: action('save'),
  review: action('review'),
  publish: action('publish'),
} satisfies Actions
