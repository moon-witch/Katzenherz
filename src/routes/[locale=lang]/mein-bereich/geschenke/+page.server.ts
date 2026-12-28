import { env } from '$env/dynamic/private'
import { member } from '$lib/server/auth/member'
import { replace } from '$lib/server/payments/gifts'
import { error, redirect } from '@sveltejs/kit'

import { z } from 'zod'
import type { Actions, PageServerLoad } from './$types'
export const load: PageServerLoad = ({ locals }) =>
  redirect(303, locals.prefix + '/mein-bereich/patenschaften#geschenke')
export const actions = {
  default: async ({ locals, request }) => {
    const f = await request.formData()
    const id = z.uuid().safeParse(f.get('id')).data ?? error(400)
    const version = z.uuid().safeParse(f.get('generation')).data ?? error(400)
    if (!f.has('confirm')) error(400)
    if (!(await replace(locals.db.$client, member(locals), id, version, env.BETTER_AUTH_SECRET)))
      error(409)
    redirect(303, locals.prefix + '/mein-bereich/patenschaften#geschenke')
  },
} satisfies Actions
