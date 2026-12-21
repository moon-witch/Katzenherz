import type { Handle } from '@sveltejs/kit'
import { env } from '$env/dynamic/private'
import { services } from '$lib/server/services'
import { isLocale } from '$lib/i18n'
let instance: ReturnType<typeof services>
export const handle: Handle = async ({ event, resolve }) => {
  const locale = event.url.pathname.split('/')[1]
  const locals = event.locals
  Object.assign(locals, (instance ??= services(env)))
  locals.locale = isLocale(locale) ? locale : 'de'
  locals.member = null
  locals.editorPending = false
  const session = await locals.auth.api.getSession({ headers: event.request.headers })
  if (session?.user.emailVerified) {
    const grant = await locals.db.query.staff.findFirst({
      where: (s, { eq }) => eq(s.userId, session.user.id),
    })
    if (grant) locals.editorPending = true
    else locals.member = session.user.id
  }
  event.setHeaders({ 'cache-control': 'private, no-store', 'x-request-id': crypto.randomUUID() })
  if (event.route.id?.includes('/admin') || event.url.pathname.startsWith('/api/admin/'))
    return new Response(null, { status: 403 })
  if (locals.editorPending && event.route.id !== '/[locale=lang]/anmelden') {
    return new Response(null, {
      status: 303,
      headers: { location: '/' + locals.locale + '/anmelden', 'cache-control': 'no-store' },
    })
  }
  return resolve(event, {
    transformPageChunk: ({ html }) => html.replace('%locale%', locals.locale),
  })
}
