// Start feedback on contact so even quick taps get a full release animation.
export function pressFeedback() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const active = new WeakMap<Element, Animation>()

  function press(event: PointerEvent | MouseEvent) {
    if (reduced.matches || event.button !== 0 || !(event.target instanceof Element)) return
    if (event.type === 'click' && event.detail !== 0) return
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

  document.addEventListener('pointerdown', press, { passive: true })
  document.addEventListener('click', press)
  return () => {
    document.removeEventListener('pointerdown', press)
    document.removeEventListener('click', press)
  }
}
