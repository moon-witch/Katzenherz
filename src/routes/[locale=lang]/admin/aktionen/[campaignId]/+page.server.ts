import { error, redirect, fail, isHttpError } from '@sveltejs/kit'
import { z } from 'zod'
import { isLocale } from '$lib/i18n'
import { results } from '$lib/server/content/campaigns'
import { changeCampaign, working, type Step } from '$lib/server/payments/fundraisers'
import type { Actions, PageServerLoad } from './$types'

const uuid = (id: unknown) => z.uuid().safeParse(id).data ?? error(404)
export const load: PageServerLoad = async ({ locals, params, url }) => {
  const sql = locals.db.$client
  const fresh = params.campaignId === 'neu'
  const id = fresh ? crypto.randomUUID() : uuid(params.campaignId)
  const head = fresh ? null : await working(sql, id)
  const other = head?.author && head.author !== locals.editor && head.revision !== head.version
  if (
    !fresh &&
    (!head ||
      (other &&
        (!head.released || url.searchParams.has('_card') || url.searchParams.has('vorschau'))))
  )
    error(404)
  const draft = other ? null : head
  const live = head?.released ? (await results(sql, head.slug))[0] : null
  const lang = url.searchParams.get('lang') ?? 'de',
    step = url.searchParams.get('step')
  const [date] = await sql<
    { today: string }[]
  >`select (clock_timestamp() at time zone 'Europe/Zurich')::date::text today`
  const details =
    fresh || url.searchParams.has('_card') || url.searchParams.has('vorschau')
      ? null
      : {
          released: head?.released,
          versions: Array.from(
            await sql<
              {
                version: string
                saved: string
                published: string | null
                featured: boolean
                source: string | null
                restored: boolean
              }[]
            >`
    select version,created as saved,published,coalesce((content->>'featured')::boolean,false) as featured,
    case when author=${locals.editor} then content->>'source' end as source,"restoredFrom" is not null as restored
    from kai_campaigns where campaign=${id} and version in (${live?.revision ?? null},${draft?.version ?? null})`,
          ),
          reports: Array.from(
            await sql<
              { entry: string; title: string; published: string }[]
            >`select entry,content->>'title' title,published from published_stories where campaign=${id} order by published desc,entry`,
          ),
        }
  return {
    manage: !fresh && url.searchParams.get('manage') === '1',
    details,
    id,
    draft,
    live,
    today: date.today,
    lang: isLocale(lang) ? lang : ('de' as const),
    step:
      live && !live.open
        ? 'closed'
        : !draft?.version || draft.published
          ? 'edit'
          : step === 'preview' && draft.approval
            ? 'preview'
            : step === 'review'
              ? 'review'
              : 'edit',
  }
}
function change(step: Step): Actions[string] {
  return async ({ locals, params, request }) => {
    const fields = await request.formData()
    const fresh = params.campaignId === 'neu'
    const id = uuid(fresh ? fields.get('id') : params.campaignId)
    let slug
    try {
      slug = await changeCampaign(locals, id, fields, step, fresh)
    } catch (e) {
      if (isHttpError(e) && [409, 422, 413].includes(e.status))
        return fail(e.status, {
          problem:
            e.status === 409
              ? 'Die Aktion hat sich geändert oder ist beendet. Bitte neu laden.'
              : 'Ziel, Datum, Texte, Bildrechte und Sprachfassungen prüfen.',
        })
      throw e
    }
    const root = locals.prefix
    redirect(
      303,
      step === 'publish'
        ? root + '/aktionen/' + slug
        : root +
            '/admin/aktionen/' +
            id +
            (step === 'close' ? '' : '?step=' + (step === 'review' ? 'preview' : 'review')),
    )
  }
}
export const actions = {
  save: change('save'),
  review: change('review'),
  publish: change('publish'),
  close: change('close'),
} satisfies Actions
