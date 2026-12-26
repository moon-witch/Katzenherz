import { kaiArticle } from '$lib/server/kai/editorialTools'
import { publication } from '$lib/server/kai/reviewTools'
import { withKai } from '$lib/server/kai/operations'
import { fail, error, isHttpError, redirect } from '@sveltejs/kit'
import { isLocale } from '$lib/i18n'
import { storyId, workingStory, changeStory, published } from '$lib/server/content/stories'
import type { PageServerLoad, Actions } from './$types'
export const load: PageServerLoad = async ({ locals, params, url }) => {
  const fresh = params.entryId === 'neu'
  const entry = fresh ? crypto.randomUUID() : storyId(params.entryId)
  const draft = fresh ? null : await workingStory(locals.db.$client, entry)
  const live = draft ? await published(locals.db.$client, entry) : null
  if (!fresh && (!draft || (draft.author !== locals.editor && live?.version !== draft.version)))
    error(404)
  const lang = url.searchParams.get('lang') ?? 'de',
    step = url.searchParams.get('step')
  const editions = draft
    ? await locals.db.$client<
        {
          version: string
          saved: string
          campaignTitle: string | null
          restored: boolean
          archive: boolean | null
          appeal: boolean | null
        }[]
      >`select r.version,r.created as saved,c.title as "campaignTitle",r."restoredFrom" is not null as restored,
  (select archived from story_origin where entry=r.entry) as archive,r.review->>'appeal'='true' as appeal
  from kai_stories r left join campaigns c on c.id=r.campaign
  where r.entry=${entry} and r.version in (${draft.version},${live?.version ?? draft.version})`
    : []
  return {
    changes:
      draft && !draft.published && step === 'review' && url.searchParams.has('_card')
        ? await withKai(locals, (c) => publication.call(c, { version: draft.version })).catch(
            () => null,
          )
        : null,
    withdrawVersion:
      live &&
      (
        await locals.db
          .$client`select version from kai_stories where version=${live.version} and author=${locals.editor}`
      ).length
        ? live.version
        : null,
    editions: Array.from(editions),
    campaigns: Array.from(
      await locals.db.$client<
        { id: string; title: string }[]
      >`select id,title from campaigns where released is not null order by title,id`,
    ),
    entry,
    draft,
    live,
    lang: isLocale(lang) ? lang : ('de' as const),
    step:
      !draft || draft.published
        ? 'edit'
        : step === 'preview' && draft.approval
          ? 'preview'
          : step === 'review'
            ? 'review'
            : 'edit',
  }
}
function action(step: 'save' | 'review' | 'publish'): Actions[string] {
  return async ({ locals, params, request }) => {
    const fields = await request.formData()
    const entry = storyId(params.entryId === 'neu' ? fields.get('entry') : params.entryId)
    try {
      if (step === 'save' && request.headers.get('x-kai') === 'draft')
        await kaiArticle(locals, entry, fields)
      else await changeStory(locals, entry, fields, step)
    } catch (e) {
      if (isHttpError(e) && [409, 422, 413].includes(e.status))
        return fail(e.status, {
          problem:
            e.status === 409
              ? 'Die Geschichte hat sich geändert. Bitte erneut prüfen.'
              : 'Text, Rechte, Foto und Sprachfassungen prüfen.',
        })
      throw e
    }
    const root = locals.prefix
    redirect(
      303,
      step === 'publish'
        ? root + '/aktuelles/' + entry
        : root + '/admin/inhalte/' + entry + '?step=' + (step === 'save' ? 'review' : 'preview'),
    )
  }
}
export const actions = {
  save: action('save'),
  review: action('review'),
  publish: action('publish'),
} satisfies Actions
