import { previousDestination } from '$lib/server/publicLinks'
import { visitorCurrency } from '$lib/server/country'
import { indexPolicy } from '$lib/search'
import { timingSafeEqual } from 'node:crypto'
import { verified } from '$lib/server/auth/editor'
import { rememberLanguage } from '$lib/server/auth/language'
import { redirect } from '@sveltejs/kit'
import type { Handle } from '@sveltejs/kit'
import { env } from '$env/dynamic/private'
import { services } from '$lib/server/services'
import { isLocale } from '$lib/i18n'
let instance: ReturnType<typeof services>
export const handle: Handle = async ({ event, resolve }) => {
  // A restored database must never receive traffic during a production drill.
  if (
    env.KH_MAIL_APPROVED === 'rehearsal' &&
    (event.url.pathname !== '/healthz' || event.request.method !== 'GET')
  )
    return new Response('Maintenance', {
      status: 503,
      headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' },
    })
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
  const { pathname, searchParams } = event.url
  const segment = pathname.split('/')[1]
  const explicit = isLocale(segment) ? '/' + segment : ''
  const localized = event.route.id?.startsWith('/[locale=lang]') === true
  const saved = event.cookies.get('kh-locale') ?? ''
  const locale = isLocale(segment)
    ? segment
    : (localized || pathname === '/launch') && isLocale(saved)
      ? saved
      : 'de'
  // A launch has no referring path. Preserve the style used by the last visit.
  const cleanLaunch = event.cookies.get('kh-clean') === '1'
  const prefix = pathname === '/launch' && !cleanLaunch ? '/' + locale : explicit
  if (localized && event.request.method === 'GET') {
    if (!event.isDataRequest && cleanLaunch !== !prefix) {
      const options = {
        path: '/',
        secure: event.url.protocol === 'https:',
        sameSite: 'lax' as const,
      }
      if (prefix) event.cookies.delete('kh-clean', options)
      else event.cookies.set('kh-clean', '1', { ...options, maxAge: 31536000 })
    }
    const selected = searchParams.get('sprache') ?? ''
    if (!prefix && isLocale(selected) && !event.isDataRequest && !pathname.startsWith('//')) {
      rememberLanguage(event.cookies, event.url, selected)
      const clean = new URL(event.url)
      clean.searchParams.delete('sprache')
      redirect(303, clean.pathname + clean.search)
    }
    if (prefix) rememberLanguage(event.cookies, event.url, locale)
  }
  if (
    env.KH_STAGE !== 'staging' &&
    localized &&
    !indexPolicy(
      pathname.slice(prefix.length) === '/' ? '' : pathname.slice(prefix.length),
      searchParams,
    ).index
  )
    event.setHeaders({ 'x-robots-tag': 'noindex, nofollow' })
  const locals = event.locals
  Object.assign(locals, (instance ??= services(env)))
  if (!event.route.id && !event.isDataRequest && ['GET', 'HEAD'].includes(event.request.method)) {
    const destination = await previousDestination(locals.db.$client, pathname)
    if (destination)
      return new Response(null, {
        status: 301,
        headers: { location: destination, 'cache-control': 'private, no-store' },
      })
  }
  const selected = searchParams.get('waehrung')
  if (
    localized &&
    event.request.method === 'GET' &&
    !event.isDataRequest &&
    !pathname.startsWith('//') &&
    (selected === 'EUR' || selected === 'CHF' || selected === 'auto')
  ) {
    if (selected === 'auto') event.cookies.delete('kh-currency', { path: '/' })
    else
      event.cookies.set('kh-currency', selected, {
        path: '/',
        maxAge: 31536000,
        httpOnly: true,
        sameSite: 'lax',
        secure: event.url.protocol === 'https:',
      })
    const rest = new URLSearchParams(searchParams)
    rest.delete('waehrung')
    redirect(303, pathname + (rest.size ? '?' + rest : ''))
  }
  // One trusted ingress appends the connecting peer. Never use forwarded addresses for authentication.
  const forwarded =
    env.KH_COUNTRY_PROXY === '1' || env.KH_STAGE === 'staging'
      ? event.request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim()
      : undefined
  locals.currency = visitorCurrency(
    event.cookies.get('kh-currency'),
    forwarded || event.getClientAddress(),
  )
  locals.locale = locale
  locals.prefix = prefix
  locals.editor = null
  locals.user = ''
  locals.sid = ''
  locals.requestId = crypto.randomUUID()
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
      headers: { location: prefix + '/anmelden', 'cache-control': 'no-store' },
    })
  }
  return resolve(event, {
    transformPageChunk: ({ html }) => html.replace('%locale%', locals.locale),
  })
}
