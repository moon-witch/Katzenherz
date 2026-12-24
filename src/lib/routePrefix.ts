import { page } from '$app/state'

// Explicit language links retain their locale, including on first render.
// Ordinary navigation uses the language preference without a path segment.
export function routePrefix(): string {
  return page.data.prefix ?? ''
}
