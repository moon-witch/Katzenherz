import { showReviewCorner } from '$lib/reviewAvailability'
import { localSimulation } from '$lib/server/payments/routes'
import { results } from '$lib/server/content/campaigns'
import { sessionStamp } from '$lib/server/auth/launch'
import { publishedPages } from '$lib/server/content/pages'
import type { LayoutServerLoad } from './$types'
export const load: LayoutServerLoad = async ({ locals, url, cookies }) => {
  const path = url.pathname === '/' ? '' : url.pathname.slice(locals.prefix.length)
  const [rates, pages, campaigns] = await Promise.all([
    locals.db.$client<
      { rate: number }[]
    >`select rate::float8 rate from ecb_rates where day=settlement_rate(now())`,
    publishedPages(locals.db.$client, locals.locale, path),
    results(locals.db.$client).catch(() => null),
  ])
  const open = campaigns?.filter((c) => c.open) ?? []
  return {
    currency: locals.currency,
    showReview: showReviewCorner(path),
    automatic: !cookies.get('kh-currency'),
    eurRate: rates[0]?.rate ?? null,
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
