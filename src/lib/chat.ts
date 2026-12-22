import { tick } from 'svelte'
import { sensitive, type Line } from './dialog'
export type Message = Line & { local?: boolean }
export function contextOf(lines: Message[]) {
  return lines
    .filter((m) => !m.local && !sensitive(m.text))
    .map(({ role, text }) => ({ role, text }))
}
export function followChat(node: HTMLElement) {
  const end = () =>
    node.scrollTo({
      top: node.scrollHeight,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  const resize = new ResizeObserver(end)
  resize.observe(node)
  const observer = new MutationObserver(end)
  observer.observe(node, { childList: true, subtree: true, characterData: true })
  node.addEventListener('load', end, true)
  void tick().then(end)
  return () => {
    resize.disconnect()
    observer.disconnect()
    node.removeEventListener('load', end, true)
  }
}
export function enter(e: KeyboardEvent & { currentTarget: HTMLTextAreaElement }) {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !e.repeat) {
    e.preventDefault()
    e.currentTarget.form?.requestSubmit()
  }
}
