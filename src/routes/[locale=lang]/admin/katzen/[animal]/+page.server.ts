import { error, fail, redirect, isHttpError } from '@sveltejs/kit'
import { z } from 'zod'
import { profileOptions } from '$lib/server/profileOptions'
import { blank, profile, translationsFrom } from '$lib/profile'
import {
  Conflict,
  workingCopy,
  saveDraft,
  reviewDraft,
  reviewSchema,
  publish,
} from '$lib/server/publication'
import { isLocale } from '$lib/i18n'
import type { PageServerLoad, Actions } from './$types'
const uuid = (v: unknown) => z.uuid().safeParse(v).data ?? error(400)
export const load: PageServerLoad = async ({ locals, params, url }) => {
  const model =
    params.animal === 'neu'
      ? {
          id: crypto.randomUUID(),
          base: null,
          version: null,
          prior: null,
          priorAsset: null,
          restoredFrom: null,
          content: blank,
          approval: null,
          asset: null,
          review: null,
        }
      : await workingCopy(locals, uuid(params.animal))
  const next = url.searchParams.get('step')
  const step =
    next === 'preview' && model.approval
      ? 'preview'
      : next === 'review' && model.version
        ? 'review'
        : 'edit'
  const lang = url.searchParams.get('lang') ?? 'de'
  return {
    ...model,
    options: step === 'edit' ? await profileOptions(locals.db.$client) : null,
    step,
    lang: isLocale(lang) ? lang : ('de' as const),
    approval: step === 'preview' ? model.approval : null,
  }
}
function failure(e: unknown) {
  if (isHttpError(e, 400))
    return fail(400, {
      message:
        'Bitte Standort und Persönlichkeit aus der Liste wählen oder als neue Option speichern.',
    })
  if (e instanceof Conflict)
    return fail(409, { message: 'Diese Fassung ist veraltet. Bitte neu laden und erneut prüfen.' })
  if (isHttpError(e) && [413, 422].includes(e.status))
    return fail(422, { message: 'Foto prüfen. JPEG, PNG oder WebP bis 8 MiB verwenden.' })
  if (isHttpError(e)) throw e
  return fail(503, { message: 'Speichern fehlgeschlagen. Bitte erneut versuchen.' })
}
export const actions = {
  save: async ({ locals, request, params }) => {
    const data = await request.formData()
    const id = uuid(params.animal === 'neu' ? data.get('id') : params.animal)
    const parsed = profile.safeParse({
      ...Object.fromEntries(data),
      gallery: undefined,
      translations: translationsFrom(data),
      ...Object.fromEntries(
        ['care', 'colony', 'rights', 'listed', 'available'].map((k) => [k, data.has(k)]),
      ),
    })
    if (!parsed.success) return fail(400, { message: 'Bitte Standort und Profilfelder prüfen.' })
    const file = data.get('photo')
    try {
      await saveDraft(
        locals,
        id,
        data.get('base') ? uuid(data.get('base')) : null,
        data.get('version') ? uuid(data.get('version')) : null,
        parsed.data,
        file instanceof File && file.size ? file : null,
        data,
      )
    } catch (e) {
      return failure(e)
    }
    redirect(303, '/' + locals.locale + '/admin/katzen/' + id + '?step=review')
  },
  review: async ({ locals, params, request, url }) => {
    const data = await request.formData()
    const fields = Object.fromEntries(data)
    if (fields.confirm !== 'correct') return fail(400, { message: 'Bitte die Prüfung bestätigen.' })
    const decision = reviewSchema.safeParse({
      target: 'confirmed',
      source: 'manual',
      changes: 'checked',
      media: 'checked',
      audience: fields.audience,
      languages: fields,
    })
    if (!decision.success) return fail(400, { message: 'Bitte alle Punkte und Sprachen prüfen.' })
    try {
      await reviewDraft(locals, uuid(params.animal), uuid(fields.version), decision.data)
    } catch (e) {
      return failure(e)
    }
    redirect(303, url.pathname + '?step=preview')
  },
  publish: async ({ locals, params, request }) => {
    const data = await request.formData()
    if (data.get('confirm') !== 'publish') return fail(400, { message: 'Bestätigung fehlt.' })
    const id = uuid(params.animal)
    let listed
    try {
      listed = await publish(locals, id, uuid(data.get('version')), uuid(data.get('approval')))
    } catch (e) {
      return failure(e)
    }
    redirect(303, '/' + locals.locale + (listed ? '/katzen/' + id : '/admin/katzen'))
  },
} satisfies Actions
