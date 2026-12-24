import type { Cookies } from '@sveltejs/kit'
import type { Locale } from '../../i18n'
export function rememberLanguage(cookies: Cookies, url: URL, language: Locale) {
  if (cookies.get('kh-locale') !== language)
    cookies.set('kh-locale', language, {
      path: '/',
      sameSite: 'lax',
      secure: url.protocol === 'https:',
      maxAge: 31536000,
    })
}
