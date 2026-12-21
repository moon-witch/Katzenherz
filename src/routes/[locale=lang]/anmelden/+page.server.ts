import { fail, redirect } from '@sveltejs/kit'
import { z } from 'zod'
import { save } from '$lib/server/catalogue'
import type { Actions } from './$types'
const limits = new Map<string, number[]>()
function limited(key: string, max: number, window: number) {
  const now = Date.now()
  const hits = (limits.get(key) ?? []).filter((n) => now - n < window)
  if (hits.length >= max) return true
  if (limits.size > 10000)
    for (const [k, v] of limits) if (now - v.at(-1)! > 600000) limits.delete(k)
  limits.set(key, [...hits, now])
  return false
}
export const actions = {
  default: async ({ locals, request, getClientAddress, url }) => {
    const data = await request.formData()
    const headers = request.headers
    const root = '/' + locals.locale
    if (data.has('logout')) {
      await locals.auth.api.signOut({ headers })
      redirect(303, root)
    }
    const email = z.email().safeParse(String(data.get('email')).trim().toLowerCase())
    if (!email.success || limited(getClientAddress(), 30, 600000))
      return fail(400, { invalid: true })
    const otp = data.get('otp')
    const body = { email: email.data }
    if (!otp) {
      if (!limited(email.data, 1, 60000)) {
        try {
          await locals.auth.api.sendVerificationOTP({ headers, body: { ...body, type: 'sign-in' } })
        } catch {
          return fail(503, { invalid: true })
        }
      }
      return body
    }
    if (limited('verify:' + email.data, 10, 600000)) return fail(429, { invalid: true })
    let result
    try {
      result = await locals.auth.api.signInEmailOTP({
        headers,
        body: { ...body, otp: String(otp) },
      })
    } catch {
      return fail(400, { ...body, invalid: true })
    }
    limits.delete(email.data)
    if (
      await locals.db.query.staff.findFirst({ where: (s, { eq }) => eq(s.userId, result.user.id) })
    )
      redirect(303, root + '/anmelden')
    const intent = z.uuid().safeParse(url.searchParams.get('save'))
    if (intent.success) await save({ ...locals, member: result.user.id }, intent.data)
    redirect(303, root + '/mein-bereich/favoriten')
  },
} satisfies Actions
