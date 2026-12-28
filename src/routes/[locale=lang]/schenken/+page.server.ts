import { error, fail, redirect } from '@sveltejs/kit'
import { z } from 'zod'
import { catalogue } from '$lib/server/catalogue'
import { localSimulation, CheckoutPaused, checkoutRoutes } from '$lib/server/payments/routes'
import { checkout, PaymentConflict } from '$lib/server/payments/payments'
import { member } from '$lib/server/auth/member'
import { limit } from '$lib/server/auth/editor'
import type { Actions, PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals, url }) => {
  const selected = z.uuid().safeParse(url.searchParams.get('cat')).data
  const months = z.enum(['3', '6', '12']).safeParse(url.searchParams.get('months')).data
  if (!locals.member)
    redirect(
      303,
      locals.prefix +
        '/anmelden?gift=buy' +
        (selected ? '&cat=' + selected : '') +
        (months ? '&months=' + months : ''),
    )
  const [day] = await locals.db.$client<
    { today: string }[]
  >`select (now() at time zone 'Europe/Zurich')::date::text today`
  const cats = (await catalogue(locals, { availableOnly: true })).map(
    ({ id, name, photo, location }) => ({ id, name, photo, location }),
  )
  if (selected && !cats.some((c) => c.id === selected)) error(404)
  return {
    currency: locals.currency,
    methods: checkoutRoutes(undefined, locals.currency).gift,
    months: Number(months || 3),
    selected,
    today: day.today,
    cats,
    key: crypto.randomUUID(),
  }
}
export const actions = {
  default: async ({ locals, request, getClientAddress }) => {
    const payer = member(locals)
    if (!localSimulation(locals.origin)) error(503)
    const sql = locals.db.$client
    if ((await limit(sql, 'checkout', getClientAddress(), 60, 600)).blocked) error(429)
    const f = await request.formData()
    if (f.get('currency') !== locals.currency) return fail(400, { invalid: true })
    if (!['personal', 'scheduled'].includes(String(f.get('mode'))))
      return fail(400, { invalid: true })
    let id: string
    try {
      id = await checkout(sql, payer, {
        key: f.get('key'),
        animal: f.get('animal'),
        campaign: null,
        currency: locals.currency,
        method: f.get('method'),
        rappen: Number(f.get('rappen')),
        locale: locals.locale,
        consent: f.has('consent'),
        gift: {
          design: f.get('design') ?? undefined,
          months: Number(f.get('months')),
          start: f.get('start'),
          sender: f.get('sender'),
          recipient: f.get('recipient'),
          message: f.get('message'),
          email: f.get('mode') === 'scheduled' ? f.get('address') : null,
        },
      })
    } catch (e) {
      if (e instanceof CheckoutPaused) error(503)
      if (e instanceof PaymentConflict || e instanceof z.ZodError)
        return fail(400, { invalid: true })
      throw e
    }
    redirect(303, locals.prefix + '/beitrag/' + id)
  },
} satisfies Actions
