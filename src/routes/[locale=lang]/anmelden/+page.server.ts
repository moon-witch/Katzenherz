import { selectedMonthly } from '$lib/server/payments/quote'
import { rememberLanguage } from '$lib/server/auth/language'
import { isLocale } from '$lib/i18n'
import { searchSuffix, searchValues } from '$lib/navigation/browse'
import { fail, redirect, error } from '@sveltejs/kit'
import { z } from 'zod'
import { destination } from '$lib/server/auth/member'
import { catalogue, save } from '$lib/server/catalogue'
import type { Actions } from './$types'
import { limit } from '$lib/server/auth/editor'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals, url }) => {
  const q = url.searchParams
  const intent = z.uuid().safeParse(q.get('answer')).success
    ? 'answer'
    : q.get('gift') === 'buy'
      ? 'gift'
      : ((['claim', 'sponsor', 'save'] as const).find(
          (k) => z.uuid().safeParse(q.get(k)).success,
        ) ?? (q.get('next') === 'favoriten' ? 'saved' : 'account'))
  const id = q.get(intent === 'gift' ? 'cat' : intent)
  const valid = z.uuid().safeParse(id).data
  const cat =
    valid && ['gift', 'sponsor', 'save'].includes(intent)
      ? (await catalogue(locals, { id: valid })).find(
          (c) => c.id === id && (intent === 'save' || c.available),
        )
      : null
  if ((intent === 'save' || intent === 'sponsor' || (intent === 'gift' && id)) && !cat) error(404)
  return {
    donation: intent === 'account' ? donationTarget(q) : undefined,
    monthly: intent === 'sponsor' ? selectedMonthly(q) : null,
    donationLogin: q.get('login') === '1',
    context: searchSuffix(searchValues(q)),
    months: giftMonths(q),
    intent,
    cat: cat
      ? {
          id: cat.id,
          name: cat.name,
          language: cat.language,
          location: cat.location,
          photo: cat.photo,
          alt: cat.alt,
        }
      : null,
    draftOwner: locals.editor,
    enrolId: locals.editorPending ? locals.sid : null,
  }
}
function donationTarget(q: URLSearchParams) {
  return z.union([z.literal('verein'), z.uuid()]).safeParse(q.get('donation')).data
}
function giftMonths(params: URLSearchParams) {
  return z.enum(['3', '6', '12']).safeParse(params.get('months')).data
}
export const actions = {
  default: async ({ locals, request, getClientAddress, url, cookies }) => {
    const data = await request.formData()
    const headers = request.headers
    const root = locals.prefix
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
      redirect(303, root || '/')
    }
    const sql = locals.db.$client
    const email = z.email().safeParse(String(data.get('email')).trim().toLowerCase())
    const mode = data.get('mode') === 'create' ? 'create' : 'login'
    if (!email.success) return fail(400, { mode, invalid: true })
    if ((await limit(sql, 'ip', getClientAddress(), 40, 600)).blocked)
      return fail(429, { mode, invalid: true, wait: true })
    const otp = data.get('otp')
    const body = { email: email.data }
    if (data.has('resend') || otp === null) {
      if (!(await limit(sql, 'send', email.data, 1, 60)).blocked) {
        try {
          await locals.auth.api.sendVerificationOTP({ headers, body: { ...body, type: 'sign-in' } })
        } catch {
          return fail(503, { mode, invalid: true })
        }
      } else return fail(429, { mode, ...body, invalid: true, wait: true })
      return { mode, ...body }
    }
    if ((await limit(sql, 'verify', email.data, 10, 600)).blocked)
      return fail(429, { mode, ...body, wait: true, invalid: true })
    let result
    try {
      result = await locals.auth.api.signInEmailOTP({
        headers,
        body: { ...body, otp: String(otp) },
      })
    } catch {
      return fail(400, { ...body, mode, invalid: true })
    }
    const { key } = await limit(sql, 'send', email.data, 1, 60)
    await sql`delete from throttle where key=${key}`
    if (
      await locals.db.query.staff.findFirst({ where: (s, { eq }) => eq(s.userId, result.user.id) })
    )
      redirect(303, root + '/anmelden')
    const answer = z.uuid().safeParse(url.searchParams.get('answer'))
    if (answer.success) redirect(303, root + '/mein-bereich/antwort/' + answer.data)
    if (url.searchParams.get('gift') === 'buy') {
      const cat = z.uuid().safeParse(url.searchParams.get('cat')).data
      const q = new URLSearchParams()
      if (cat) q.set('cat', cat)
      const months = giftMonths(url.searchParams)
      if (months) q.set('months', months)
      redirect(303, root + '/schenken' + (q.size ? '?' + q : ''))
    }
    const claim = z.uuid().safeParse(url.searchParams.get('claim'))
    if (claim.success) redirect(303, root + '/einladung/' + claim.data)
    const sponsor = z.uuid().safeParse(url.searchParams.get('sponsor'))
    if (sponsor.success) {
      const monthly = selectedMonthly(url.searchParams)
      redirect(
        303,
        root +
          '/patenschaft/' +
          sponsor.data +
          (monthly ? '?monthly=' + (monthly / 100).toFixed(2) : ''),
      )
    }
    const donation = donationTarget(url.searchParams)
    if (donation) redirect(303, root + '/spenden?donation=' + donation)
    const intent = z.uuid().safeParse(url.searchParams.get('save'))
    if (intent.success) {
      await save({ ...locals, member: result.user.id }, intent.data)
      const q = new URLSearchParams(searchValues(url.searchParams))
      q.set('saved', '1')
      redirect(303, root + '/katzen/' + intent.data + '?' + q)
    }
    const [account] = await sql<
      { websiteLocale: string | null }[]
    >`select "websiteLocale" from users where id=${result.user.id}`
    const language =
      account.websiteLocale && isLocale(account.websiteLocale)
        ? account.websiteLocale
        : locals.locale
    if (!root) rememberLanguage(cookies, url, language)
    const next = destination(url.searchParams.get('next'))
    redirect(303, (root ? '/' + language : '') + '/mein-bereich' + (next ? '/' + next : ''))
  },
} satisfies Actions
