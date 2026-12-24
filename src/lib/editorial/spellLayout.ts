// Inputs have no text nodes. Measure a matching off-screen copy and draw only
// the interactive marks, leaving selection, composition and undo to the control.
export function wordBoxes(node: HTMLElement, text: string, index: number, length: number) {
  const field = node instanceof HTMLTextAreaElement || node instanceof HTMLInputElement
  const box = node.getBoundingClientRect()
  const mirror = document.createElement('div')
  if (field) {
    const css = getComputedStyle(node)
    for (const key of [
      'font-family',
      'font-size',
      'font-weight',
      'font-style',
      'line-height',
      'letter-spacing',
      'word-spacing',
      'text-align',
      'text-indent',
      'direction',
      'white-space',
      'overflow-wrap',
      'word-break',
      'padding',
      'tab-size',
    ])
      mirror.style.setProperty(key, css.getPropertyValue(key))
    Object.assign(mirror.style, {
      position: 'fixed',
      visibility: 'hidden',
      left: '0',
      top: '0',
      margin: '0',
      border: 'none',
      boxSizing: 'border-box',
      width: node.clientWidth + 'px',
    })
    if (node instanceof HTMLInputElement) mirror.style.whiteSpace = 'pre'
    mirror.textContent = text
    document.body.append(mirror)
  }
  try {
    const child = (field ? mirror : node).firstChild
    if (!child || child.textContent !== text) return []
    const range = document.createRange()
    range.setStart(child, index)
    range.setEnd(child, index + length)
    const dx = field ? box.left + node.clientLeft - node.scrollLeft : 0
    const dy = field
      ? box.top +
        node.clientTop -
        node.scrollTop +
        (node instanceof HTMLInputElement ? (node.clientHeight - mirror.offsetHeight) / 2 : 0)
      : 0
    return [...range.getClientRects()].flatMap((r) => {
      const x = Math.max(box.left, r.left + dx),
        y = Math.max(box.top, r.top + dy)
      const width = Math.min(box.right, r.right + dx) - x,
        height = Math.min(box.bottom, r.bottom + dy) - y
      return width > 1 && height > 3 ? [{ x, y, width, height }] : []
    })
  } finally {
    mirror.remove()
  }
}
