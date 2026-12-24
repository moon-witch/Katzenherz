import type { Locale } from '../i18n'

// A native dialog keeps focus inside the decision even when opened from the mobile assistant.
export function confirmAction(
  target: HTMLElement | null,
  question: string,
  action = 'Verwerfen',
  locale: Locale = 'de',
  dismiss?: string,
): Promise<boolean> {
  if (!target?.isConnected || document.querySelector('.decision[open]'))
    return Promise.resolve(false)
  const anchor = target
  const dialog = document.createElement('dialog')
  dialog.className = 'decision'
  dialog.lang = locale
  dialog.setAttribute('aria-label', question)
  const text = document.createElement('p')
  text.textContent = question
  const actions = document.createElement('div')
  const cancel = document.createElement('button')
  const accept = document.createElement('button')
  cancel.type = accept.type = 'button'
  cancel.textContent =
    dismiss ?? (locale === 'en' ? 'Cancel' : locale === 'el' ? 'Ακύρωση' : 'Abbrechen')
  accept.textContent = action
  actions.append(cancel, accept)
  dialog.append(text, actions)
  document.body.append(dialog)
  const initial = anchor.getBoundingClientRect()
  return new Promise((resolve) => {
    const events = new AbortController()
    const { signal } = events
    function finish(ok = false) {
      if (signal.aborted) return
      events.abort()
      dialog.close()
      dialog.remove()
      if (anchor.isConnected) anchor.focus({ preventScroll: true })
      resolve(ok && anchor.isConnected)
    }
    function position() {
      if (!anchor.isConnected) return finish()
      const box = anchor.getClientRects().length ? anchor.getBoundingClientRect() : initial
      const viewport = window.visualViewport
      const left = (viewport?.offsetLeft ?? 0) + 10
      const top = (viewport?.offsetTop ?? 0) + 10
      const width = (viewport?.width ?? innerWidth) - 20
      const height = (viewport?.height ?? innerHeight) - 20
      dialog.style.maxWidth = width + 'px'
      dialog.style.maxHeight = height + 'px'
      const x = box.left + (box.width - dialog.offsetWidth) / 2
      const y =
        box.bottom + 8 + dialog.offsetHeight <= top + height
          ? box.bottom + 8
          : box.top - dialog.offsetHeight - 8
      dialog.style.left = Math.max(left, Math.min(x, left + width - dialog.offsetWidth)) + 'px'
      dialog.style.top = Math.max(top, Math.min(y, top + height - dialog.offsetHeight)) + 'px'
    }
    cancel.onclick = () => finish()
    accept.onclick = () => finish(true)
    dialog.oncancel = (e) => {
      e.preventDefault()
      finish()
    }
    dialog.onkeydown = (e) => e.stopPropagation()
    dialog.onclick = (e) => {
      if (e.target !== dialog) return
      const b = dialog.getBoundingClientRect()
      if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
        finish()
    }
    window.addEventListener('pagehide', () => finish(), { signal })
    window.addEventListener('popstate', () => finish(), { signal })
    window.addEventListener('resize', position, { signal })
    window.addEventListener('scroll', position, { signal, capture: true })
    window.visualViewport?.addEventListener('resize', position, { signal })
    window.visualViewport?.addEventListener('scroll', position, { signal })
    dialog.showModal()
    position()
    cancel.focus({ preventScroll: true })
  })
}
