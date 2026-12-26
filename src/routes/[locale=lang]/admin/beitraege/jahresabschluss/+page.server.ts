import { withKai } from '$lib/server/kai/operations'
import { annual } from '$lib/server/kai/reviewTools'
import { env } from '$env/dynamic/private'
import { error, fail } from '@sveltejs/kit'
import { annualReview, approveAnnual } from '$lib/server/supporters/annual'
import { requireEditor } from '$lib/server/auth/editor'
import type { Actions, PageServerLoad } from './$types'
function selected(url: URL) {
  const current = Number(
    new Intl.DateTimeFormat('de-CH', { timeZone: 'Europe/Zurich', year: 'numeric' }).format(
      new Date(),
    ),
  )
  const year = Number(url.searchParams.get('year') ?? current - 1)
  if (!Number.isInteger(year) || year < 1900 || year > current) error(400)
  return { year, current }
}
export const load: PageServerLoad = async ({ locals, url }) => {
  const { year, current } = selected(url)
  const summary = url.searchParams.has('_card')
    ? await withKai(locals, (c) => annual.call(c, { year })).catch(() => null)
    : null
  return locals.db.$client.begin(async (tx) => {
    const actor = await requireEditor(tx, locals)
    const [pending] =
      await tx`select count(*)::int n from direct_donors where member is null and jsonb_array_length(history)>0`
    const history = await tx<
      { recipient: string; state: string; id: string; amount: string; name: string }[]
    >`select recipient,state,id,amount,name from annual_statements where year=${year} order by created desc`
    return {
      year,
      current,
      pending: pending.n,
      summary,
      history,
      rows: await annualReview(tx, year),
      allowed: actor === env.KH_STATEMENT_APPROVER,
    }
  })
}
export const actions: Actions = {
  default: async ({ locals, url, request }) => {
    const { year } = selected(url)
    const form = await request.formData()
    const ok = await locals.db.$client.begin(async (tx) => {
      const actor = await requireEditor(tx, locals)
      if (actor !== env.KH_STATEMENT_APPROVER) error(403)
      return approveAnnual(tx, actor, year, form)
    })
    return ok ? { ok: true } : fail(409, { ok: false })
  },
}
