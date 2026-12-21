import type { Cookies } from '@sveltejs/kit'
import { createHash } from 'node:crypto'
import { sections, type Section } from '../association'
import { isLocale, type Locale } from '../i18n'

// Only a navigation hint. The hook verifies the session and passkey on every
// request, including the destination. Never store draft text or a return URL.
const sessionTag = (locals: App.Locals) => createHash('sha256').update(locals.sid).digest('hex')
export function rememberChat(locals: App.Locals, cookies: Cookies, section: Section, lang: Locale) {
  if (!locals.editor) return
  cookies.set('kh-chat', [sessionTag(locals), section, lang].join('.'), {
    path: '/',
    secure: locals.origin.startsWith('https:'),
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 8 * 3600,
  })
}
export function chatTarget(locals: App.Locals, cookies: Cookies) {
  if (!locals.editor) return null
  const [tag, key, lang] = (cookies.get('kh-chat') ?? '').split('.')
  const section = sections.find((s) => s === key)
  const base = '/' + locals.locale + '/admin/seiten/'
  if (tag === sessionTag(locals) && section && isLocale(lang))
    return base + section + '?lang=' + lang
  return '/' + locals.locale + '/admin'
}

export function sessionStamp(locals: App.Locals) {
  if (!locals.sid) return ''
  const role = locals.editor ? 'editor' : locals.member ? 'member' : 'pending'
  return createHash('sha256')
    .update(role + ':' + locals.sid)
    .digest('hex')
}
