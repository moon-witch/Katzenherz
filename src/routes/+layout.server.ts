import { results } from '$lib/server/campaigns'
import { chatTarget, sessionStamp } from '$lib/server/launch'
import { publishedPages } from '$lib/server/pages'
import type { LayoutServerLoad } from './$types'
export const load: LayoutServerLoad = async ({ locals, url, cookies }) => {
  const path = url.pathname.slice(locals.locale.length + 1)
  const [pages, campaigns] = await Promise.all([
    publishedPages(locals.db.$client, locals.locale, path),
    results(locals.db.$client).catch(() => null),
  ])
  const open = campaigns?.filter((c) => c.open) ?? []
  return {
    pages,
    appeals: path === '' || path === '/' ? open : [],
    count: open.length,
    results: campaigns?.some((c) => !c.open),
    unavailable: !campaigns,
    stage: locals.origin === 'https://katzenherz-staging.moonwitch.art',
    simulation: ['localhost', '127.0.0.1'].includes(new URL(locals.origin).hostname),
    locale: locals.locale,
    path,
    search: url.search,
    origin: locals.origin,
    stamp: sessionStamp(locals),
    member: !!locals.member,
    editor: !!locals.editor,
    chat: chatTarget(locals, cookies),
    pending: locals.editorPending,
  }
}
