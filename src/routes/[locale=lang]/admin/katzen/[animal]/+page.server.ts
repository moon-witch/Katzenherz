import { env } from '$env/dynamic/private'
import { coatEnabled } from '$lib/server/kai/coatVision'
import { catalogueCoats } from '$lib/server/animals/catalogueCoats'
import { kaiProfile } from '$lib/server/kai/editorialTools'
import { publication } from '$lib/server/kai/reviewTools'
import { withKai } from '$lib/server/kai/operations'
import { error, fail, redirect, isHttpError } from '@sveltejs/kit'
import { z } from 'zod'
import { deletionBlock, eraseProfile } from '$lib/server/animals/profileDeletion'
import { profileOptions } from '$lib/server/animals/profileOptions'
import { blank, profile, translationsFrom, sponsorshipAvailable } from '$lib/profile'
import {
  Conflict,
  workingCopy,
  saveDraft,
  reviewDraft,
  reviewSchema,
  publish,
} from '$lib/server/animals/publication'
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
  const [detail] =
    url.searchParams.has('_card') || url.searchParams.has('vorschau') || params.animal === 'neu'
      ? []
      : await locals.db.$client<
          {
            readers: number
            favourites: number
            updates: number
            questions: number
            aliases: string[]
            published: string | null
            updated: string | null
            today: string
          }[]
        >`select
    (select count(distinct person)::int from supporters s where s.animal=${model.id} and has_access(s.person,s.animal,null,now())) readers,
    (select count(*)::int from favourites where "animalId"=${model.id}) favourites,
    (select count(*)::int from supporter_updates where animal=${model.id} and published is not null) updates,
    (select count(*)::int from questions where animal=${model.id} and closed is null) questions,
    array(select alias from instagram_aliases where animal=${model.id} order by alias) aliases,
    (select "publishedAt"::text from profiles where "animalId"=${model.id} and current) published,
    (select updated::text from profile_drafts where animal=${model.id} and author=${locals.editor}) updated,
    (now() at time zone 'Europe/Zurich')::date::text today`
  return {
    ...model,
    offerCoat:
      coatEnabled(env) &&
      !catalogueCoats[model.id] &&
      !model.content.coat &&
      !!model.asset &&
      !model.content.placeholder &&
      model.content.rights,
    changes:
      model.version && step !== 'edit' && url.searchParams.has('_card')
        ? await withKai(locals, (c) => publication.call(c, { version: model.version! })).catch(
            () => null,
          )
        : null,
    deletion:
      next === 'delete' && model.prior
        ? { reason: await deletionBlock(locals.db.$client, model.id, locals.editor!) }
        : null,
    detail: detail ?? null,
    reviewed: !!model.approval,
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
  erase: async ({ locals, params, request }) => {
    const f = await request.formData()
    if (f.get('confirm') !== 'erase' || f.get('animal') !== params.animal || !f.has('draft'))
      return fail(400, { message: 'Bitte bestätige die endgültige Löschung.' })
    const reason = await eraseProfile(
      locals,
      uuid(params.animal),
      uuid(f.get('revision')),
      f.get('draft') ? uuid(f.get('draft')) : null,
    )
    if (reason) return fail(409, { message: reason })
    return { erased: true }
  },
  save: async ({ locals, request, params }) => {
    const data = await request.formData()
    const id = uuid(params.animal === 'neu' ? data.get('id') : params.animal)
    const parsed = profile.safeParse({
      ...Object.fromEntries(data),
      featured: 0,
      coat: data.get('coat') || undefined,
      detectedCoat: undefined,
      gallery: undefined,
      available: sponsorshipAvailable(data.has('listed'), data.has('available')),
      translations: translationsFrom(data),
      ...Object.fromEntries(['care', 'colony', 'rights', 'listed'].map((k) => [k, data.has(k)])),
    })
    if (!parsed.success) return fail(400, { message: 'Bitte Standort und Profilfelder prüfen.' })
    const file = data.get('photo')
    try {
      const base = data.get('base') ? uuid(data.get('base')) : null
      const version = data.get('version') ? uuid(data.get('version')) : null
      if (request.headers.get('x-kai') === 'draft')
        await kaiProfile(locals, { id, base, version, content: parsed.data }, data)
      else
        await saveDraft(
          locals,
          id,
          base,
          version,
          parsed.data,
          file instanceof File && file.size ? file : null,
          data,
        )
    } catch (e) {
      return failure(e)
    }
    redirect(303, locals.prefix + '/admin/katzen/' + id + '?step=review')
  },
  review: async ({ locals, params, request, url }) => {
    const data = await request.formData()
    const fields = Object.fromEntries(data)
    if (fields.confirm !== 'correct') return fail(400, { message: 'Bitte die Prüfung bestätigen.' })
    const decision = reviewSchema.safeParse({
      coat: fields.reviewCoat || undefined,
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
    redirect(303, locals.prefix + (listed ? '/katzen/' + id : '/admin/katzen'))
  },
} satisfies Actions
