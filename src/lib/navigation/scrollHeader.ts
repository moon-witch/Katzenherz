// The dock is fixed inside the header. Moving the sticky inset instead of
// transforming the container keeps the dock relative to the viewport.
export function scrollHeader(node: HTMLElement) {
  const root = document.documentElement
  const controller = new AbortController()
  const { signal } = controller
  let height = 0,
    limit = 0,
    previous = 0,
    distance = 0,
    frame = 0
  const y = () => Math.min(limit, Math.max(0, window.scrollY))
  function reset() {
    previous = y()
    distance = 0
  }
  function reveal() {
    root.removeAttribute('data-header-hidden')
    reset()
  }
  function measure() {
    height = node.offsetHeight
    limit = Math.max(0, root.scrollHeight - window.innerHeight)
    root.style.setProperty('--header-height', height + 'px')
    reset()
  }
  function update() {
    frame = 0
    const top = y()
    const delta = top - previous
    previous = top
    if (!top) return reveal()
    const focus = document.activeElement
    if (
      node.matches(':focus-within') ||
      focus?.matches('input,textarea,select,[contenteditable=true]') ||
      document.querySelector(':popover-open,dialog[open]')
    ) {
      distance = 0
      return
    }
    if (!delta) return
    if (Math.sign(delta) !== Math.sign(distance)) distance = 0
    distance += delta
    if (distance <= -8) reveal()
    else if (top > height && distance >= 16) root.setAttribute('data-header-hidden', '')
  }
  // A fragment may have been positioned before the font or measured header
  // or archive disclosure was ready. Correct it once before user interaction.
  let pending: AbortController | undefined
  function navigate(restore: boolean, clampedAt?: number, keepPosition = false) {
    pending?.abort()
    measure()
    if (keepPosition) return
    reveal()
    const hash = location.hash
    if (restore || !['#arbeit', '#aktionen', '#ergebnisse', '#donation'].includes(hash)) return
    const target = document.getElementById(hash.slice(1))
    if (!target) return
    const stop = new AbortController()
    pending = stop
    for (const event of ['wheel', 'touchstart', 'pointerdown', 'keydown']) {
      window.addEventListener(event, () => stop.abort(), { signal: stop.signal, passive: true })
    }
    void document.fonts.ready.then(() =>
      requestAnimationFrame(() => {
        if (stop.signal.aborted) return
        stop.abort()
        if (location.hash !== hash || !target.isConnected) return
        if (clampedAt !== undefined && window.scrollY !== clampedAt) return
        const top = target.getBoundingClientRect().top
        const inset = parseFloat(getComputedStyle(root).scrollPaddingTop)
        const expanded = hash === '#ergebnisse' && target.querySelector('details[open]')
        if (
          top < inset + 12 ||
          (expanded && top > inset + 20 && window.scrollY + innerHeight < root.scrollHeight)
        ) {
          target.scrollIntoView({ block: 'start' })
          reveal()
        }
      }),
    )
  }
  const size = new ResizeObserver(measure)
  size.observe(node)
  size.observe(document.body)
  measure()
  node.addEventListener('focusin', reveal, { signal })
  // Browsers can scroll a sticky control into view just before focus. That
  // adjustment isn't an upward gesture and mustn't move the target mid-click.
  function pinControl(event: Event) {
    if (event.target instanceof Element && event.target.closest('.member-tabs, #stories')) reset()
  }
  document.addEventListener('pointerdown', pinControl, { signal, capture: true })
  document.addEventListener('focusin', pinControl, { signal })
  window.addEventListener('resize', measure, { signal })
  window.addEventListener(
    'popstate',
    (event) => {
      // A native fragment jump in WebKit can stop at the old page bottom.
      // Capture it before the router expands the archive and the limit changes.
      if (!event.state && location.hash === '#ergebnisse' && Math.abs(window.scrollY - limit) < 1)
        navigate(false, window.scrollY)
    },
    { signal, capture: true },
  )
  window.addEventListener('hashchange', reveal, { signal })
  window.addEventListener(
    'scroll',
    () => {
      if (!frame) frame = requestAnimationFrame(update)
    },
    { passive: true, signal },
  )
  return {
    reset: navigate,
    destroy() {
      pending?.abort()
      controller.abort()
      size.disconnect()
      cancelAnimationFrame(frame)
      root.style.removeProperty('--header-height')
      root.removeAttribute('data-header-hidden')
    },
  }
}
