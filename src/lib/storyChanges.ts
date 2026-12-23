import { diffArrays } from 'diff'

function words(text: string) {
  return text.match(/[\p{L}\p{M}\p{N}]+|\s+|./gu) ?? []
}

export function storyChanges(before: string, after: string) {
  // Bound work for wholesale rewrites. Always keep both texts lossless.
  const parts = diffArrays(words(before), words(after), { maxEditLength: 600 })
  if (!parts) return [{ removed: before, added: after, same: '' }]
  const result: { removed: string; added: string; same: string }[] = []
  for (const part of parts) {
    const value = part.value.join('')
    if (!part.added && !part.removed) {
      result.push({ same: value, removed: '', added: '' })
      continue
    }
    const last = result.at(-1)
    if (last && !last.same) last[part.added ? 'added' : 'removed'] = value
    else
      result.push({ same: '', added: part.added ? value : '', removed: part.removed ? value : '' })
  }
  // Read a rewritten phrase as a single replacement, preserving the shared spaces.
  const grouped: typeof result = []
  for (const item of result) {
    const space = grouped.at(-1)?.same
    const left = grouped.at(-2)
    if (
      space &&
      /^[ \t]+$/.test(space) &&
      left?.added &&
      left.removed &&
      item.added &&
      item.removed
    ) {
      left.added += space + item.added
      left.removed += space + item.removed
      grouped.pop()
    } else grouped.push(item)
  }
  return grouped
}
