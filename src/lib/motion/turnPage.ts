import type { OnNavigate } from '@sveltejs/kit'
import './turnPage.css'

// Only a normal link activation from the review corner should turn a page.
// Let SvelteKit own history, focus, scroll restoration and modified clicks.
export function turnPage({ type, from, to, complete }: OnNavigate) {
  const corner = document.querySelector<HTMLAnchorElement>('a.year-note')
  if (
    type !== 'link' ||
    from?.url.pathname === to?.url.pathname ||
    !corner ||
    corner.href !== to?.url.href ||
    !document.startViewTransition ||
    matchMedia('(prefers-reduced-motion: reduce)').matches
  )
    return

  const root = document.documentElement
  return new Promise<void>((resume) => {
    root.classList.add('turning-page')
    const transition = document.startViewTransition(async () => {
      resume()
      await complete
    })
    const cleanup = () => root.classList.remove('turning-page')
    void transition.finished.then(cleanup, cleanup)
  })
}
