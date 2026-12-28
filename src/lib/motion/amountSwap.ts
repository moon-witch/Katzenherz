export function amountSwap(node: HTMLElement) {
  const observer = new MutationObserver(() => {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      node.animate(
        [
          { opacity: 0.25, transform: 'translateY(4px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 240, easing: 'ease-out' },
      )
  })
  observer.observe(node, { childList: true })
  return () => observer.disconnect()
}
