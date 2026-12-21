import { fail, redirect } from '@sveltejs/kit'
import { z } from 'zod'
import { save } from '$lib/server/catalogue'
import type { Actions } from './$types'
import { limit } from '$lib/server/editor'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = ({ locals }) => ({
  draftOwner: locals.editor,
  enrolId: locals.editorPending ? locals.sid : null,
})
export const actions = {
  default: async ({ locals, request, getClientAddress, url, cookies }) => {
    const data = await request.formData()
    const headers = request.headers
    const root = '/' + locals.locale
    if (data.has('signout') || data.has('logout')) {
      if (locals.sid) {
        const sql = locals.db.$client
        if (data.has('everywhere') && !locals.editorPending)
          await sql`delete from sessions where "userId"=${locals.user}`
        else await sql`delete from sessions where id=${locals.sid} and "userId"=${locals.user}`
      }
      await locals.auth.api.signOut({ headers })
      for (const { name } of cookies.getAll()) {
        if (name === 'kh-chat' || name.startsWith('kh-invite-') || name.startsWith('kh-donation-'))
          cookies.delete(name, { path: '/', secure: url.protocol === 'https:' })
      }
      redirect(303, root)
    }
    const sql = locals.db.$client
    const email = z.email().safeParse(String(data.get('email')).trim().toLowerCase())
    if (!email.success || (await limit(sql, 'ip', getClientAddress(), 40, 600)).blocked)
      return fail(400, { invalid: true })
    const otp = data.get('otp')
    const body = { email: email.data }
    if (!otp) {
      if (!(await limit(sql, 'send', email.data, 1, 60)).blocked) {
        try {
          await locals.auth.api.sendVerificationOTP({ headers, body: { ...body, type: 'sign-in' } })
        } catch {
          return fail(503, { invalid: true })
        }
      }
      return body
    }
    if ((await limit(sql, 'verify', email.data, 10, 600)).blocked)
      return fail(429, { invalid: true })
    let result
    try {
      result = await locals.auth.api.signInEmailOTP({
        headers,
        body: { ...body, otp: String(otp) },
      })
    } catch {
      return fail(400, { ...body, invalid: true })
    }
    const { key } = await limit(sql, 'send', email.data, 1, 60)
    await sql`delete from throttle where key=${key}`
    if (
      await locals.db.query.staff.findFirst({ where: (s, { eq }) => eq(s.userId, result.user.id) })
    )
      redirect(303, root + '/anmelden')
    const answer = z.uuid().safeParse(url.searchParams.get('answer'))
    if (answer.success) redirect(303, root + '/mein-bereich/antwort/' + answer.data)
    if (url.searchParams.get('gift') === 'buy') redirect(303, root + '/schenken')
    const claim = z.uuid().safeParse(url.searchParams.get('claim'))
    if (claim.success) redirect(303, root + '/einladung/' + claim.data)
    const sponsor = z.uuid().safeParse(url.searchParams.get('sponsor'))
    if (sponsor.success) redirect(303, root + '/patenschaft/' + sponsor.data)
    const intent = z.uuid().safeParse(url.searchParams.get('save'))
    if (intent.success) await save({ ...locals, member: result.user.id }, intent.data)
    const [account] = await sql<
      { websiteLocale: string | null }[]
    >`select "websiteLocale" from users where id=${result.user.id}`
    redirect(303, '/' + (account.websiteLocale ?? locals.locale) + '/mein-bereich/favoriten')
  },
} satisfies Actions
