import './pawprints.css'

export function pawprints(cat: HTMLElement) {
  const trail = document.createElement('div')
  trail.className = 'paw-trail'
  trail.setAttribute('aria-hidden', 'true')
  cat.before(trail)
  let side = 1

  // The body bobs once per footfall, including at the faster running cadence.
  function step(event: AnimationEvent) {
    if (event.animationName !== 'tabby-bob') return
    const box = cat.getBoundingClientRect()
    const origin = trail.getBoundingClientRect()
    const facing = Number(cat.style.getPropertyValue('--facing'))
    const heel = facing > 0 ? 0.3 : 0.7
    const x = box.left - origin.left + box.width * heel
    const y = box.bottom - origin.top - 11 + side * 3
    for (const mark of trail.querySelectorAll('span')) {
      if (Math.hypot(mark.offsetLeft - x, mark.offsetTop - y) < 15) return
    }
    const print = document.createElement('span')
    print.style.left = x + 'px'
    print.style.top = y + 'px'
    print.style.rotate = facing * (90 + side * 13) + 'deg'
    side *= -1
    print.onanimationend = () => print.remove()
    trail.append(print)
  }

  cat.addEventListener('animationstart', step)
  cat.addEventListener('animationiteration', step)
  return {
    clear: () => trail.replaceChildren(),
    destroy() {
      cat.removeEventListener('animationstart', step)
      cat.removeEventListener('animationiteration', step)
      trail.remove()
    },
  }
}
