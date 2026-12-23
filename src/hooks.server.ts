import { indexPolicy } from '$lib/search'
import { timingSafeEqual } from 'node:crypto'
import { verified } from '$lib/server/editor'
import type { Handle } from '@sveltejs/kit'
import { env } from '$env/dynamic/private'
import { services } from '$lib/server/services'
import { isLocale } from '$lib/i18n'
let instance: ReturnType<typeof services>
export const handle: Handle = async ({ event, resolve }) => {
  if (env.KH_STAGE === 'staging') {
    event.setHeaders({ 'x-robots-tag': 'noindex, nofollow' })
    if (event.url.pathname !== '/healthz') {
      const secret = env.KH_STAGE_PASSWORD
      const expected = Buffer.from('Basic ' + Buffer.from('staging:' + secret).toString('base64'))
      const actual = Buffer.from(event.request.headers.get('authorization') ?? '')
      if (
        !secret ||
        secret.length < 32 ||
        actual.length !== expected.length ||
        !timingSafeEqual(actual, expected)
      ) {
        return new Response('KatzenHerz staging', {
          status: 401,
          headers: {
            'x-robots-tag': 'noindex, nofollow',
            'www-authenticate': 'Basic realm="KatzenHerz staging"',
            'cache-control': 'private, no-store',
          },
        })
      }
    }
  }
  const locale =
    event.url.pathname === '/launch'
      ? (event.cookies.get('kh-locale') ?? 'de')
      : event.url.pathname.split('/')[1]
  if (
    env.KH_STAGE !== 'staging' &&
    isLocale(locale) &&
    !indexPolicy(event.url.pathname.slice(locale.length + 1), event.url.searchParams).index
  )
    event.setHeaders({ 'x-robots-tag': 'noindex, nofollow' })
  const locals = event.locals
  Object.assign(locals, (instance ??= services(env)))
  locals.locale = isLocale(locale) ? locale : 'de'
  locals.editor = null
  locals.user = ''
  locals.sid = ''
  locals.requestId = crypto.randomUUID()
  if (
    isLocale(locale) &&
    event.request.method === 'GET' &&
    event.cookies.get('kh-locale') !== locale
  )
    event.cookies.set('kh-locale', locale, {
      path: '/',
      sameSite: 'lax',
      secure: event.url.protocol === 'https:',
      maxAge: 31536000,
    })
  locals.destination = event.url.pathname.split('/mein-bereich/')[1]
  locals.member = null
  locals.editorPending = false
  const session = await locals.auth.api.getSession({ headers: event.request.headers })
  if (session?.user.emailVerified) {
    locals.user = session.user.id
    locals.sid = session.session.id
    const grant = await locals.db.query.staff.findFirst({
      where: (s, { eq }) => eq(s.userId, session.user.id),
    })
    if (grant?.active && (await verified(locals.db.$client, locals.sid, locals.user)))
      locals.editor = locals.user
    else if (grant) locals.editorPending = true
    else locals.member = session.user.id
  }
  event.setHeaders({ 'cache-control': 'private, no-store', 'x-request-id': locals.requestId })
  if (
    !locals.editor &&
    (event.route.id?.includes('/admin') || event.url.pathname.startsWith('/api/admin/'))
  )
    return new Response(null, { status: 403, headers: { 'cache-control': 'private, no-store' } })
  if (
    locals.editorPending &&
    event.route.id !== '/[locale=lang]/anmelden' &&
    event.route.id !== '/api/session' &&
    event.route.id !== '/api/passkey'
  ) {
    return new Response(null, {
      status: 303,
      headers: { location: '/' + locals.locale + '/anmelden', 'cache-control': 'no-store' },
    })
  }
  return resolve(event, {
    transformPageChunk: ({ html }) => html.replace('%locale%', locals.locale),
  })
}
