import { page } from '$app/state'
import { disableScrollHandling, pushState, goto } from '$app/navigation'
import type { BeforeNavigate, OnNavigate } from '@sveltejs/kit'
import './scroll.css'

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// Let the browser and SvelteKit own the fragment, focus and history. Limit
// smooth behaviour to the fragment jump so history restoration stays exact.
let reset = 0
function sectionScroll() {
  const root = document.documentElement
  root.dataset.sectionScroll = ''
  clearTimeout(reset)
  reset = window.setTimeout(() => delete root.dataset.sectionScroll, 100)
}

// Same-document fragment links bypass the router, including repeated clicks.
export function sectionClick(event: MouseEvent) {
  if (
    event.defaultPrevented ||
    event.button ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey
  )
    return
  const link = event.target instanceof Element && event.target.closest('a')
  if (!link || link.target || link.hasAttribute('download') || !link.hash || link.hash === '#main')
    return
  if (
    link.origin === location.origin &&
    link.pathname === location.pathname &&
    link.search === location.search
  )
    sectionScroll()
}

export function sectionNavigation({ to, type }: OnNavigate) {
  // The catalogue's onNavigate can run before this layout hook on direct loads.
  // Only interrupt an earlier fragment jump, never this navigation's results scroll.
  if (activeScroll?.kind === 'section') activeScroll.cancel()
  if (type === 'link' && to?.url.hash && !to.url.hash.startsWith('#cat-')) sectionScroll()
  else delete document.documentElement.dataset.sectionScroll
}

// Scroll while the current list still has its full height. Replacing it first
// could clamp the viewport straight to the bottom of a much shorter result.
export function resultsNavigation({ type, from, to }: OnNavigate) {
  if (
    type === 'popstate' ||
    !from ||
    !to ||
    from.url.pathname !== to.url.pathname ||
    to.url.hash ||
    from.url.search === to.url.search ||
    !scrollY ||
    reduced() ||
    document.hidden
  )
    return
  disableScrollHandling()
  const y = scrollY
  const duration = Math.min(340, 160 + Math.sqrt(y) * 4)
  return animateScroll('results', duration, (progress) => y * (1 - progress) ** 3)
}

// Start during the request. Let SvelteKit commit a fast response immediately,
// keeping enough height for the browser to scroll through a shorter result set.
export function storyNavigation() {
  let sequence = 0
  let finish: (() => void) | undefined
  function begin({ type, from, to }: BeforeNavigate) {
    finish = undefined
    if (activeScroll?.kind === 'results') activeScroll.cancel()
    if (
      type === 'popstate' ||
      !from ||
      !to ||
      to.url.hash ||
      from.url.pathname !== to.url.pathname ||
      !['filter', 'q'].some(
        (key) => from.url.searchParams.get(key) !== to.url.searchParams.get(key),
      )
    )
      return
    const toolbar = document.getElementById('stories')
    const container = toolbar?.parentElement
    if (!toolbar || !container) return
    const start = scrollY
    // The toolbar is sticky. Its sibling stays in normal document flow even
    // when the featured story above it disappears.
    function target() {
      const results = toolbar?.nextElementSibling
      if (!toolbar || !results) return scrollY
      const inset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
      return scrollY + results.getBoundingClientRect().top - toolbar.offsetHeight - inset
    }
    const align = () => window.scrollTo({ top: target(), behavior: 'instant' })
    finish = align
    const offset = start - target()
    if (reduced() || document.hidden || Math.abs(offset) < 3) return
    const hold = String(++sequence)
    container.dataset.scrolling = hold
    // Reserve only the visible stretch, even after many batches.
    container.style.minHeight =
      Math.max(0, window.innerHeight - container.getBoundingClientRect().top) + 'px'
    let done = false
    finish = () => {
      if (done) align()
    }
    void animateScroll('results', 460, (t) => {
      done = t === 1
      return target() + offset * (1 - t) ** 3
    }).then(() => {
      if (container.dataset.scrolling !== hold) return
      delete container.dataset.scrolling
      container.style.removeProperty('min-height')
    })
  }
  function commit() {
    if (!finish) return
    disableScrollHandling()
    return finish
  }
  return { begin, commit }
}

export function scrollPanelTo(panel: HTMLElement, target: Element) {
  const start = panel.scrollTop
  const distance = target.getBoundingClientRect().top - panel.getBoundingClientRect().top - 10
  if (reduced()) panel.scrollTop += distance
  else void animateScroll('panel', 390, (t) => start + distance * (1 - (1 - t) ** 3), panel)
}

export function scrollToTop() {
  const start = scrollY
  if (reduced()) {
    activeScroll?.cancel()
    window.scrollTo({ top: 0, behavior: 'instant' })
    return
  }
  void animateScroll('section', Math.min(900, 480 + start / 12), (t) => start * (1 - t) ** 3)
}

type ScrollKind = 'section' | 'results' | 'panel'
let activeScroll: { kind: ScrollKind; cancel: () => void } | undefined
function animateScroll(
  kind: ScrollKind,
  duration: number,
  position: (progress: number) => number,
  scroller: Window | HTMLElement = window,
) {
  activeScroll?.cancel()
  let previous = performance.now()
  let elapsed = 0
  return new Promise<void>((resolve) => {
    activeScroll = { kind, cancel: finish }
    const stop = new AbortController()
    let frame = 0
    function finish() {
      cancelAnimationFrame(frame)
      stop.abort()
      activeScroll = undefined
      resolve()
    }
    function step(now: number) {
      // Do not skip the entire transition when a render blocks the main thread.
      elapsed += Math.max(0, Math.min(50, now - previous))
      previous = now
      const progress = Math.min(1, elapsed / duration)
      scroller.scrollTo({ top: position(progress), behavior: 'instant' })
      if (progress === 1) finish()
      else frame = requestAnimationFrame(step)
    }
    for (const event of [
      'pointerdown',
      'wheel',
      'touchstart',
      'keydown',
      'visibilitychange',
      'popstate',
    ]) {
      window.addEventListener(event, finish, { signal: stop.signal, passive: true, capture: true })
    }
    frame = requestAnimationFrame(step)
  })
}

export function jumpToSection(event: MouseEvent & { currentTarget: HTMLAnchorElement }) {
  if (
    event.defaultPrevented ||
    event.button ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  )
    return
  const hash = event.currentTarget.hash
  const target = document.getElementById(hash.slice(1))
  if (!target) return
  event.preventDefault()
  if (location.hash !== hash) {
    // eslint-disable-next-line svelte/no-navigation-without-resolve -- A fragment keeps the current base, path and query.
    pushState(hash, page.state)
  }
  scrollToSection(target)
}

export async function goToHelp(event: MouseEvent & { currentTarget: HTMLAnchorElement }) {
  if (
    event.defaultPrevented ||
    event.button ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    event.altKey
  )
    return
  if (event.currentTarget.pathname === location.pathname) return jumpToSection(event)
  event.preventDefault()
  const url = new URL(event.currentTarget.href)
  // eslint-disable-next-line svelte/no-navigation-without-resolve -- Same-origin, locale-prefixed navigation link.
  await goto(url.href, { noScroll: true, keepFocus: true })
  if (location.href !== url.href) return
  window.scrollTo({ top: 0, behavior: 'instant' })
  await document.fonts.ready
  requestAnimationFrame(() => {
    const section = document.getElementById(url.hash.slice(1))
    if (section && location.href === url.href) scrollToSection(section)
  })
}
function scrollToSection(target: HTMLElement) {
  target.focus({ preventScroll: true })
  // Native smooth scrolling can traverse most of this short jump in a few frames.
  const start = scrollY
  const root = document.documentElement
  const padding = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0
  const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0
  const distance = target.getBoundingClientRect().top - padding - margin
  if (reduced() || Math.abs(distance) < 2) {
    target.scrollIntoView({ behavior: 'instant', block: 'start' })
    return
  }
  void animateScroll('section', 640, (t) => start + distance * t * t * (3 - 2 * t))
}
