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
      document.querySelector(':popover-open,dialog[open],#facets:not([hidden])')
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
  const size = new ResizeObserver(measure)
  size.observe(node)
  size.observe(document.body)
  measure()
  node.addEventListener('focusin', reveal, { signal })
  window.addEventListener('resize', measure, { signal })
  window.addEventListener('hashchange', reveal, { signal })
  window.addEventListener(
    'scroll',
    () => {
      if (!frame) frame = requestAnimationFrame(update)
    },
    { passive: true, signal },
  )
  return {
    reset() {
      measure()
      reveal()
    },
    destroy() {
      controller.abort()
      size.disconnect()
      cancelAnimationFrame(frame)
      root.style.removeProperty('--header-height')
      root.removeAttribute('data-header-hidden')
    },
  }
}
