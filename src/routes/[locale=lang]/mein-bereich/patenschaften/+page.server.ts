import { env } from '$env/dynamic/private'
import { member } from '$lib/server/auth/member'
import { replace } from '$lib/server/payments/gifts'
import { error, fail, redirect, type RequestEvent } from '@sveltejs/kit'
import { z } from 'zod'
import { changeSponsorship, recognitionSettings } from '$lib/server/payments/sponsorship'
import { sponsorships } from '$lib/server/payments/giving'
import { sentGifts } from '$lib/server/payments/sent'
export const actions = { update: updateSponsorship, replaceGift }
export async function load(event: RequestEvent) {
  return { ...(await sponsorships(event)), items: await sentGifts(event.locals) }
}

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
  if (data.get('op') !== 'amount')
    return {
      saved: true,
      credit: (await recognitionSettings(sql, payer)).find((c) => c.animal === animal),
    }
  redirect(303, locals.prefix + '/mein-bereich/zahlungen?updated=' + animal)
}

async function replaceGift({ locals, request }: RequestEvent) {
  const f = await request.formData()
  const id = z.uuid().safeParse(f.get('id')).data ?? error(400)
  const version = z.uuid().safeParse(f.get('generation')).data ?? error(400)
  if (!f.has('confirm')) error(400)
  if (!(await replace(locals.db.$client, member(locals), id, version, env.BETTER_AUTH_SECRET)))
    error(409)
  redirect(303, locals.prefix + '/mein-bereich/patenschaften#geschenke')
}
