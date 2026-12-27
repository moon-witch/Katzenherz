export function pressFeedback() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const active = new WeakMap<Element, Animation>()

  // Touch starts can become scrolls. Wait for the browser to confirm a tap
  // with a click, including on WebKit where click can be a MouseEvent.
  let touch = false
  function start(event: PointerEvent) {
    touch = event.pointerType === 'touch'
    if (!touch) press(event)
  }
  function activate(event: MouseEvent) {
    if (touch || event.detail === 0) press(event)
    touch = false
  }

  function press(event: MouseEvent) {
    if (reduced.matches || event.button !== 0 || !(event.target instanceof Element)) return
    const control = event.target.closest(
      'button:enabled, a.action, a.catalogue, a.give, .social a, #menu a, #languages a, .people summary, .album .quick a, .album .chips a, .album .albumCard h2 a, .diary a, .help a, .help summary',
    )
    if (!control || !control.closest('header, .interactive-paper, .album, .diary, .help, footer'))
      return
    // Large, transparent hit areas should animate only their visible artwork.
    const target =
      control.closest('.albumCard h2')?.closest('article') ??
      control.querySelector('.tabby-art, .arrow') ??
      control
    active.get(target)?.cancel()
    const animation = target.animate(
      [{ scale: 1 }, { scale: 0.95, offset: 0.27 }, { scale: 1.025, offset: 0.68 }, { scale: 1 }],
      { duration: 260, easing: 'ease-out' },
    )
    active.set(target, animation)
  }

  document.addEventListener('pointerdown', start, { passive: true })
  document.addEventListener('click', activate)
  return () => {
    document.removeEventListener('pointerdown', start)
    document.removeEventListener('click', activate)
  }
}
