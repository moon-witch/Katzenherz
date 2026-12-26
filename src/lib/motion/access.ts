import { tick } from 'svelte'
import { revealTab } from '$lib/navigation/tabMotion'

// Measure before Svelte swaps fields. Keep the actual inputs live for autofill and focus.
export async function revealAccessStep(panel: HTMLElement) {
  const card = panel.closest('form')
  if (!card) return
  const height = card.offsetHeight
  card
    .getAnimations()
    .find((motion) => motion.id === 'access-size')
    ?.cancel()
  await tick()
  if (!card.isConnected || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  revealTab(panel)
  const next = card.offsetHeight
  if (height === next) return
  card.animate([{ height: height + 'px' }, { height: next + 'px' }], {
    id: 'access-size',
    duration: 300,
    easing: 'cubic-bezier(.2,.8,.2,1)',
  })
}
