import { tick } from 'svelte'
import { sensitive, type Line } from './dialog'
export type Message = Line & {
  local?: boolean
  tasks?: true
  step?: string
  entries?: { label: string; value: string }[]
}
export function taskCount(count: number) {
  if (!count) return 'Aktuell sind keine Aufgaben offen.'
  if (count === 1) return 'Aktuell ist eine Aufgabe offen.'
  return 'Aktuell sind ' + count + ' Aufgaben offen.'
}
export function contextOf(lines: Message[]) {
  return lines
    .filter((m) => !m.local && !m.step && !sensitive(m.text))
    .map(({ role, text }) => ({ role, text }))
}
export function followChat(node: HTMLElement) {
  const end = () => {
    const widget = node.querySelector<HTMLElement>('.inlineEditor, .task-answer')
    if (node.querySelector('.earlier[open]') || widget?.contains(document.activeElement)) return
    node.scrollTo({
      top: widget
        ? node.scrollTop +
          widget.getBoundingClientRect().top -
          node.getBoundingClientRect().top -
          12
        : node.scrollHeight,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }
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
