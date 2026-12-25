import { slide } from 'svelte/transition'

export function collapse(node: HTMLElement) {
  return slide(node, {
    duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 170,
    axis: 'x',
  })
}
