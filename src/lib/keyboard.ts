// The visual viewport shrinks independently of the layout viewport on some
// phones. Keep the active field visible without following ordinary scrolling.
export function keyboard(node: HTMLElement) {
  const viewport = window.visualViewport
  let frame = 0
  function adjust() {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => {
      const field = document.activeElement
      if (
        !(field instanceof HTMLElement) ||
        !node.contains(field) ||
        !field.matches('textarea,input,select')
      )
        return
      const panel = field.closest('.taskcard')
      if (panel) {
        const bounds = panel.getBoundingClientRect()
        const rect = field.getBoundingClientRect()
        if (rect.bottom > bounds.bottom - 12 || rect.top < bounds.top + 12)
          panel.scrollTop += rect.top - bounds.top - 12
        return
      }
      const top = viewport?.offsetTop ?? 0
      const bottom = top + (viewport?.height ?? window.innerHeight)
      const box = field.getBoundingClientRect()
      if (box.bottom > bottom - 16) window.scrollBy(0, box.bottom - bottom + 16)
      else if (box.top < top + 12) window.scrollBy(0, box.top - top - 12)
    })
  }
  node.addEventListener('focusin', adjust)
  viewport?.addEventListener('resize', adjust)
  return {
    destroy() {
      cancelAnimationFrame(frame)
      node.removeEventListener('focusin', adjust)
      viewport?.removeEventListener('resize', adjust)
    },
  }
}
