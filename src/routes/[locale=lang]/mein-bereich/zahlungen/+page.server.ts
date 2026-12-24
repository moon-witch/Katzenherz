export { account as load } from '$lib/server/payments/giving'
import { member } from '$lib/server/payments/giving'
import { cancel, PaymentConflict } from '$lib/server/payments/payments'
import { error, redirect } from '@sveltejs/kit'
import type { Actions } from './$types'
import { z } from 'zod'
export const actions = {
  default: async ({ locals, request }) => {
    const payer = member(locals)
    const form = await request.formData()
    const kind = z.enum(['cancel', 'revoke']).safeParse(form.get('confirm')).data ?? error(400)
    const id = z.uuid().safeParse(form.get('contract')).data ?? error(400)
    try {
      await cancel(locals.db.$client, payer, id, kind, locals.requestId)
    } catch (e) {
      if (e instanceof PaymentConflict) error(404)
      throw e
    }
    redirect(303, locals.prefix + '/mein-bereich/zahlungen')
  },
} satisfies Actions
