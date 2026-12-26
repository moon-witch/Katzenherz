import { fail, redirect, type RequestEvent } from '@sveltejs/kit'
import { z } from 'zod'
import { changeSponsorship } from '$lib/server/payments/sponsorship'
export const actions = { update: updateSponsorship }
export { sponsorships as load } from '$lib/server/payments/giving'

async function updateSponsorship({ locals, request }: RequestEvent) {
  const payer = locals.member
  const data = await request.formData()
  const animal = z.uuid().safeParse(data.get('animal')).data

  if (!payer || !animal) return fail(403, { invalid: true })
  const sql = locals.db.$client
  const ok = await changeSponsorship(sql, payer, animal, locals.requestId, {
    op: data.get('op'),
    publish: data.get('publish'),
    display: data.get('display'),
    consentVersion: data.get('consentVersion'),
    contract: data.get('contract'),
    monthly: data.get('monthly'),
    consent: data.get('consent'),
    period: data.get('period'),
    expected: data.get('expected'),
  })
  if (!ok) return fail(409, { invalid: true })
  redirect(303, locals.prefix + '/mein-bereich/patenschaften?updated=' + animal)
}
