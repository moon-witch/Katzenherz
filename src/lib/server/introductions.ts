import type { Cat } from './catalogue'
export function introduction(cat: Pick<Cat, 'personality' | 'story' | 'summary'>) {
  if (cat.summary) return cat.summary
  if (cat.personality?.trim()) return cat.personality.trim()
  const first = cat.story.trim().match(/^.{12,92}?[.!?](?=\s|$)/u)?.[0]
  return first && !/ursprüngliche Beitrag|keine Geschichte|^Wir freuen uns/i.test(first)
    ? first
    : ''
}
