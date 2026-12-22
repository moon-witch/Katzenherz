const easing = 'cubic-bezier(.2,.8,.2,1)'
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// Animate the incoming DOM only. Never snapshot private content or replace a live form.
export function revealTab(panel: HTMLElement | null, fadeOnly = false) {
  if (!panel || reduced() || !panel.animate) return
  const previous = panel.getAnimations().find((a) => a.id === 'tab-content')
  const opacity = previous ? getComputedStyle(panel).opacity : '0.48'
  previous?.cancel()
  panel.animate(
    { opacity: [opacity, '1'], ...(fadeOnly ? {} : { translate: ['0 6px', '0 0'] }) },
    { id: 'tab-content', duration: 225, easing },
  )
}

// Only the marker moves. The real selected style handles SSR, resize and reduced motion.
export function tabStrip(node: HTMLElement) {
  const site = node.dataset.tabs === 'site'
  const selected = () => {
    const matches = node.querySelectorAll<HTMLElement>(
      ':scope > [aria-current], :scope > [aria-pressed=true]',
    )
    // The public header uses different account links at desktop and dock widths.
    return site
      ? [...matches].find((el) => el.offsetWidth && !el.classList.contains('give'))
      : matches[0]
  }
  let last = selected()
  let marker: HTMLSpanElement | undefined
  function clear() {
    marker?.remove()
    marker = undefined
  }
  const observer = new MutationObserver(() => {
    const next = selected()
    if (next === last) return
    const old = last
    last = next
    const from = (marker ?? old)?.getBoundingClientRect()
    clear()
    if (site && matchMedia('(max-width: 1150px)').matches) return
    if (!next || !from?.width || !next.offsetWidth || reduced() || !node.animate) return
    const to = next.getBoundingClientRect()
    const line = site || node.dataset.tabs === 'line'
    const thickness = site ? 2 : 3
    const pill = document.createElement('span')
    pill.className = 'tab-marker'
    pill.setAttribute('aria-hidden', 'true')
    const style = getComputedStyle(next)
    Object.assign(pill.style, {
      left: next.offsetLeft + 'px',
      top: next.offsetTop + (line ? next.offsetHeight - thickness : 0) + 'px',
      width: next.offsetWidth + 'px',
      height: line ? thickness + 'px' : next.offsetHeight + 'px',
      borderRadius: line ? '0' : style.borderRadius,
      background: line ? 'var(--kh-palette-rose)' : style.backgroundColor,
      boxShadow: line ? 'none' : style.boxShadow,
    })
    node.append(pill)
    marker = pill
    const x = from.left - to.left
    const y = line ? from.bottom - to.bottom : from.top - to.top
    const scaleY = line ? 1 : from.height / to.height
    const animation = pill.animate(
      [
        {
          transform: `translate(${x}px,${y}px) scale(${from.width / to.width},${scaleY})`,
        },
        { transform: 'none' },
      ],
      { id: 'tab-indicator', duration: 285, easing },
    )
    const done = () => {
      if (marker === pill) clear()
    }
    animation.onfinish = animation.oncancel = done
  })
  observer.observe(node, {
    subtree: true,
    attributes: true,
    attributeFilter: ['aria-current', 'aria-pressed'],
  })
  return () => {
    observer.disconnect()
    clear()
  }
}
