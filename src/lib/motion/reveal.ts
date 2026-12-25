import './reveal.css'

// Leave server-rendered content visible, including when scripting is disabled.
export function reveal(selector: string, append = false) {
  return (node: HTMLElement) => {
    if (
      !('IntersectionObserver' in window) ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return

    const observer = new IntersectionObserver((entries) => {
      let order = 0
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue
        observer.unobserve(target)
        if (target.matches(':focus-within, :target')) continue
        target.setAttribute('data-reveal', String(Math.min(order++, 2)))
      }
    })
    node.querySelectorAll(selector).forEach((element) => observer.observe(element))
    const additions = append
      ? new MutationObserver((records) => {
          for (const record of records)
            for (const child of record.addedNodes)
              if (child instanceof Element && child.matches(selector)) observer.observe(child)
        })
      : undefined
    additions?.observe(node, { childList: true })
    return () => {
      additions?.disconnect()
      observer.disconnect()
    }
  }
}
