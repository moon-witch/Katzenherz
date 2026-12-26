// Keep the native summary keyboard controls and let the panel size itself between toggles.
export function disclosure(details: HTMLDetailsElement) {
  const summary = details.querySelector('summary')
  const panel = summary?.nextElementSibling
  if (!summary || !(panel instanceof HTMLElement)) return
  let motion: Animation | undefined

  const toggle = (event: MouseEvent) => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      motion?.cancel()
      motion = undefined
      return
    }
    event.preventDefault()
    if (motion) {
      motion.reverse()
      return
    }
    const opening = !details.open
    details.open = true
    const animation = panel.animate(
      [
        { height: '0px', opacity: 0 },
        { height: panel.scrollHeight + 'px', opacity: 1 },
      ],
      { duration: 300, fill: 'both', easing: 'ease', id: 'disclosure' },
    )
    motion = animation
    if (!opening) {
      animation.currentTime = 300
      animation.reverse()
    }
    animation.onfinish = () => {
      if (motion !== animation) return
      details.open = animation.playbackRate > 0
      animation.cancel()
      motion = undefined
    }
  }

  summary.addEventListener('click', toggle)
  return () => {
    summary.removeEventListener('click', toggle)
    motion?.cancel()
  }
}
