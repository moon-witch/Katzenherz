import { error, fail, isHttpError, redirect } from '@sveltejs/kit'
import type { Actions, PageServerLoad } from './$types'
import { schedule } from '$lib/server/kai/kaiWork'
import {
  shortReview,
  approveUpdate,
  readDraft,
  saveUpdate,
  uuid,
} from '$lib/server/supporters/updates'
import { translationsFrom } from '$lib/profile'
import { updateContent } from '$lib/account/updates'
import { isLocale, locales } from '$lib/i18n'
export const load: PageServerLoad = async ({ locals, params, url }) => {
  const sql = locals.db.$client
  const draft = params.id === 'neu' ? null : await readDraft(sql, locals.editor!, uuid(params.id))
  const animal = draft?.animal ?? uuid(url.searchParams.get('animal'))
  const [cat] = await sql<
    { name: string | null; location: string }[]
  >`select a.name,l.name as location from animals a join locations l on l.id=a."locationId" where a.id=${animal} and not a.memorial`
  if (!cat) error(404)
  const sponsors = await sql<
    { id: string; email: string }[]
  >`select distinct u.id,u.email from users u join supporters o on o.person=u.id where o.animal=${animal} and has_access(u.id,${animal},null,now()) order by u.email`
  const step = url.searchParams.get('step')
  const lang = url.searchParams.get('lang') ?? 'de'
  const next = draft?.published
    ? (await schedule(sql, locals.editor!)).find((t) => t.id !== animal)
    : null
  const delivery = await sql<
    { state: string; total: number }[]
  >`select state,count(*)::int as total from notices where target=${draft?.id ?? null} group by state`
  return {
    hearts: draft?.published
      ? (
          await sql<
            { n: number }[]
          >`select count(*)::int n from update_feedback where post=${params.id} and heart`
        )[0].n
      : 0,
    quick:
      step === 'review' &&
      draft &&
      !draft.video &&
      !draft.published &&
      !draft.recipient &&
      !draft.correctionOf
        ? await shortReview(sql, animal, draft.version)
        : null,
    nextCat: next
      ? {
          title: next.title,
          path:
            (
              await sql<
                { id: string }[]
              >`select id from supporter_updates where author=${locals.editor!} and animal=${next.id} and "correctionOf" is null and recipient is null and published is null and discarded is null order by created desc limit 1`
            )[0]?.id ?? 'neu?animal=' + next.id,
        }
      : null,
    draft,
    cat,
    animal,
    sponsors: Array.from(sponsors),
    newId: crypto.randomUUID(),
    delivery: Array.from(delivery),
    lang: isLocale(lang) ? lang : ('de' as const),
    step: draft?.published
      ? 'done'
      : draft && step === 'preview' && draft.approval
        ? 'preview'
        : draft && step === 'review'
          ? 'review'
          : 'edit',
  }
}
function issue(e: unknown) {
  if (isHttpError(e) && [409, 422, 413].includes(e.status))
    return fail(e.status, {
      message:
        e.status === 409
          ? 'Entwurf oder Empfängerliste geändert. Bitte erneut prüfen.'
          : 'Medien, Rechte, Alternativtext, Zeitmarken und Sprachfassungen prüfen.',
    })
  if (e instanceof Error && 'code' in e && e.code === '40001')
    return fail(409, { message: 'Gleichzeitige Änderung. Bitte erneut prüfen.' })
  throw e
}
export const actions = {
  save: async ({ locals, request, params }) => {
    const fields = await request.formData()
    const id = uuid(params.id === 'neu' ? fields.get('id') : params.id)
    const version = params.id === 'neu' ? null : uuid(fields.get('version'))
    const content = updateContent.safeParse({
      ...Object.fromEntries(fields),
      rights: fields.has('rights'),
      videoAlt: Object.fromEntries(locales.map((l) => [l, fields.get(l + '-videoAlt') ?? ''])),
      translations: translationsFrom(fields),
    })
    if (!content.success) return fail(400, { message: 'Bitte Nachricht prüfen.' })

    try {
      await saveUpdate(
        locals,
        id,
        version,
        uuid(fields.get('animal')),
        fields.get('recipient') === 'shared' ? null : uuid(fields.get('recipient')),
        content.data,
        fields,
      )
    } catch (e) {
      return issue(e)
    }
    redirect(303, locals.prefix + '/admin/entwuerfe/' + id + '?step=review')
  },
  review: async ({ locals, params, request, url }) => {
    const fields = await request.formData()
    try {
      await approveUpdate(locals, uuid(params.id), uuid(fields.get('version')), fields, false)
    } catch (e) {
      return issue(e)
    }
    redirect(303, url.pathname + (fields.has('quick') ? '' : '?step=preview'))
  },
  publish: async ({ locals, params, request, url }) => {
    const fields = await request.formData()
    try {
      await approveUpdate(locals, uuid(params.id), uuid(fields.get('version')), fields, true)
    } catch (e) {
      return issue(e)
    }
    redirect(303, url.pathname)
  },
} satisfies Actions
