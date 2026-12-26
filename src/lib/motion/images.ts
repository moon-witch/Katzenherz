import './images.css'

// One attachment for the whole content area, including lazy images, gallery
// replacements and new batches. Never fade an already painted SSR image out.
export function smoothImages(root: HTMLElement) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const pending = new WeakMap<HTMLImageElement, symbol>()

  function clear(img: HTMLImageElement) {
    pending.delete(img)
    img.removeAttribute('data-photo-pending')
  }

  function prepare(img: HTMLImageElement) {
    clear(img)
    if (reduced.matches || img.complete || (!img.src && !img.srcset)) return
    pending.set(img, Symbol())
    img.setAttribute('data-photo-pending', '')
  }

  function scan(node: Element) {
    if (node instanceof HTMLImageElement) prepare(node)
    else node.querySelectorAll('img').forEach(prepare)
  }

  async function loaded(event: Event) {
    const img = event.target
    if (!(img instanceof HTMLImageElement)) return
    const token = pending.get(img)
    if (!token) return
    // Wait for load before decode() so offscreen lazy images stay lazy.
    try {
      await img.decode()
    } catch {
      // A replacement request can interrupt decoding.
    }
    if (pending.get(img) !== token) return
    clear(img)
    if (!reduced.matches && img.naturalWidth && root.contains(img)) {
      img.animate([{ opacity: 0 }, {}], { id: 'photo-in', duration: 320, easing: 'ease-out' })
    }
  }

  function failed(event: Event) {
    if (event.target instanceof HTMLImageElement) clear(event.target)
  }

  const observer = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'attributes' && record.target instanceof HTMLImageElement)
        prepare(record.target)
      for (const child of record.addedNodes) if (child instanceof Element) scan(child)
    }
  })
  root.addEventListener('load', loaded, true)
  root.addEventListener('error', failed, true)
  observer.observe(root, { childList: true, subtree: true, attributeFilter: ['src', 'srcset'] })
  scan(root)
  return () => {
    observer.disconnect()
    root.removeEventListener('load', loaded, true)
    root.removeEventListener('error', failed, true)
    root.querySelectorAll<HTMLImageElement>('img[data-photo-pending]').forEach(clear)
  }
}
