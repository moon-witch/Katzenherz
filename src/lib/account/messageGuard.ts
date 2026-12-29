import { beforeNavigate, goto } from '$app/navigation'
import type { Locale } from '../i18n'
import { confirmAction } from '../navigation/confirmAction'

// Private text stays in the live form. The browser handles tab close and reload.
export function messageGuard(locale: () => Locale, dirty: () => boolean) {
  const question = () =>
    locale() === 'en'
      ? 'Discard your unsent message?'
      : locale() === 'el'
        ? 'Να διαγραφεί το μήνυμα που δεν έχει σταλεί;'
        : 'Deine ungesendete Nachricht verwerfen?'
  let allowed: string | undefined
  beforeNavigate((nav) => {
    if (!dirty() || (allowed === nav.to?.url.href && allowed !== undefined)) {
      allowed = undefined
      return
    }
    nav.cancel()
    if (nav.willUnload || !nav.to) return
    const target = nav.to.url
    // Allow SvelteKit to restore the current history entry before replaying Back.
    requestAnimationFrame(async () => {
      const anchor =
        document.activeElement instanceof HTMLElement ? document.activeElement : document.body
      if (!(await discard(anchor))) return
      allowed = target.href
      if (nav.type === 'popstate') history.go(nav.delta)
      // eslint-disable-next-line svelte/no-navigation-without-resolve -- SvelteKit already resolved this same-origin destination.
      else await goto(target)
    })
  })
  const discard = async (anchor: HTMLElement) =>
    !dirty() ||
    (await confirmAction(
      anchor,
      question(),
      locale() === 'en' ? 'Discard' : locale() === 'el' ? 'Διαγραφή' : 'Verwerfen',
      locale(),
    ))

  return discard
}
