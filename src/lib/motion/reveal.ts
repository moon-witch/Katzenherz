import './reveal.css'

// Leave server-rendered content visible. The page transition owns the initial
// viewport, since the observer's first notification can arrive after paint.
export function reveal(selector: string, append = false) {
  return (node: HTMLElement) => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    if (!('IntersectionObserver' in window) || reduced.matches) return

    const offscreen = new WeakSet<Element>()
    const observer = new IntersectionObserver(
      (entries) => {
        let order = 0
        for (const { target, isIntersecting, boundingClientRect: rect } of entries) {
          if (!isIntersecting) {
            offscreen.add(target)
            continue
          }
          observer.unobserve(target)
          // Pre-roll just outside the viewport. If a jump or history restoration
          // has already put the section on screen, don't rewind it.
          if (!offscreen.has(target) || (rect.top < innerHeight && rect.bottom > 0)) continue
          if (reduced.matches || target.matches(':focus-within, :target')) continue
          target.setAttribute('data-reveal', String(Math.min(order++, 2)))
        }
      },
      { rootMargin: '64px 0px' },
    )
    node.querySelectorAll(selector).forEach((element) => observer.observe(element))
    const additions = append
      ? new MutationObserver((records) => {
          // Mutation observers run before paint, so new cards already in view
          // can start immediately. Observe the rest for their first scroll.
          const visible: Element[] = []
          for (const record of records)
            for (const child of record.addedNodes)
              if (child instanceof Element && child.matches(selector)) {
                const rect = child.getBoundingClientRect()
                if (rect.top < innerHeight && rect.bottom > 0) visible.push(child)
                else observer.observe(child)
              }
          if (!reduced.matches)
            visible.forEach((card, i) => card.setAttribute('data-reveal', String(Math.min(i, 2))))
        })
      : undefined
    additions?.observe(node, { childList: true })
    return () => {
      additions?.disconnect()
      observer.disconnect()
    }
  }
}
