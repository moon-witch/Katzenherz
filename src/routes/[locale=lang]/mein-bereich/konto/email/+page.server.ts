import { member } from '$lib/server/auth/member'
import { limit } from '$lib/server/auth/editor'
import { fail, redirect } from '@sveltejs/kit'
import { z } from 'zod'
import type { Actions, PageServerLoad } from './$types'

async function address(locals: App.Locals) {
  const id = member(locals)
  const [user] = await locals.db.$client<
    { email: string }[]
  >`select email from users where id=${id}`
  return user.email
}
export const load: PageServerLoad = async ({ locals }) => ({ email: await address(locals) })
export const actions = {
  default: async ({ locals, request, getClientAddress }) => {
    const id = member(locals)
    const sql = locals.db.$client
    const email = await address(locals)
    const fields = await request.formData()
    const newEmail = z.email().safeParse(
      String(fields.get('newEmail') ?? '')
        .trim()
        .toLowerCase(),
    ).data
    if (!newEmail || email === newEmail) return fail(400, { problem: 'invalid' as const })
    const headers = request.headers
    const otp = String(fields.get('otp') ?? '')
    const step = fields.get('step')
    if (
      (await limit(sql, 'ip', getClientAddress(), 40, 600)).blocked ||
      (await limit(sql, 'change', id, 12, 600)).blocked
    )
      return fail(429, { problem: 'wait' as const })
    try {
      if (step === 'current') {
        if ((await limit(sql, 'change-target', newEmail, 3, 600)).blocked)
          return fail(429, { problem: 'wait' as const })
        await locals.auth.api.requestEmailChangeEmailOTP({ headers, body: { newEmail, otp } })
        return { newEmail, step: 'next' as const }
      }
      if (step !== 'next') {
        if ((await limit(sql, 'change-send', id, 1, 60)).blocked)
          return fail(429, { problem: 'wait' as const })
        await locals.auth.api.sendVerificationOTP({
          headers,
          body: { email, type: 'email-verification' },
        })
        return { newEmail, step: 'current' as const }
      }
      await locals.auth.api.changeEmailEmailOTP({ headers, body: { newEmail, otp } })
    } catch {
      if (step === 'current' || step === 'next')
        return fail(400, { newEmail, step, problem: 'expired' as const })
      return fail(503, { problem: 'retry' as const })
    }
    await sql`delete from sessions where "userId"=${id} and id<>${locals.sid}`
    redirect(303, locals.prefix + '/mein-bereich/konto?emailChanged=1')
  },
} satisfies Actions
