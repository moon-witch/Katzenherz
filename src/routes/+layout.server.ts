import { localSimulation } from '$lib/server/payments/routes'
import { results } from '$lib/server/content/campaigns'
import { sessionStamp } from '$lib/server/auth/launch'
import { publishedPages } from '$lib/server/content/pages'
import type { LayoutServerLoad } from './$types'
export const load: LayoutServerLoad = async ({ locals, url }) => {
  const path = url.pathname === '/' ? '' : url.pathname.slice(locals.prefix.length)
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
    simulation: localSimulation(locals.origin),
    locale: locals.locale,
    prefix: locals.prefix,
    path,
    search: url.search,
    origin: locals.origin,
    stamp: sessionStamp(locals),
    member: !!locals.member,
    editor: !!locals.editor,
    pending: locals.editorPending,
  }
}
