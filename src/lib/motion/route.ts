export type Point = { x: number; y: number }
export type Box = { left: number; right: number; top: number; bottom: number }
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

// Each box already includes the walker's footprint. Travelling along a padded
// edge is safe, but a segment must never cross the interior, even diagonally.
function clear(a: Point, b: Point, boxes: Box[]) {
  return !boxes.some(({ left, right, top, bottom }) => {
    const dx = b.x - a.x
    const dy = b.y - a.y
    if (!dx && (a.x <= left || a.x >= right)) return false
    if (!dy && (a.y <= top || a.y >= bottom)) return false
    const x1 = dx ? (left - a.x) / dx : -Infinity
    const x2 = dx ? (right - a.x) / dx : Infinity
    const y1 = dy ? (top - a.y) / dy : -Infinity
    const y2 = dy ? (bottom - a.y) / dy : Infinity
    return (
      Math.max(0, Math.min(x1, x2), Math.min(y1, y2)) <
      Math.min(1, Math.max(x1, x2), Math.max(y1, y2))
    )
  })
}

// Shortest visible route via obstacle corners. A second pass may use the
// clipped space beyond the screen, but only if the visible route failed.
export function route(start: Point, end: Point, boxes: Box[], bounds: Box, width: number): Point[] {
  if (clear(start, end, boxes)) return [end]
  const points = [start, end]
  for (const box of boxes) {
    for (const x of [box.left, box.right]) {
      for (const y of [box.top, box.bottom]) {
        if (
          x >= bounds.left &&
          x <= bounds.right &&
          y >= bounds.top &&
          y <= bounds.bottom &&
          clear({ x, y }, { x, y }, boxes)
        )
          points.push({ x, y })
      }
    }
  }

  function search() {
    const costs = points.map(() => Infinity)
    const previous: number[] = []
    const visited = new Set<number>()
    costs[0] = 0
    while (true) {
      let best = -1
      let cost = Infinity
      for (const [i, value] of costs.entries()) {
        if (!visited.has(i) && value < cost) {
          best = i
          cost = value
        }
      }
      if (best < 0) return []
      if (best === 1) {
        const path: Point[] = []
        for (let i = 1; i !== 0; i = previous[i]) path.unshift(points[i])
        return path
      }
      visited.add(best)
      const a = points[best]
      for (const [i, b] of points.entries()) {
        if (visited.has(i)) continue
        // Horizontal exits keep the cat on the page right up to a barrier.
        // Penalize time beyond the edge so it returns at the first open gap.
        const beyond =
          a.x < bounds.left || a.x > bounds.right || b.x < bounds.left || b.x > bounds.right
        if (beyond && a.x !== b.x && a.y !== b.y) continue
        const next = cost + distance(a, b) * (beyond && a.x === b.x ? 5 : 1)
        if (next < costs[i] && clear(a, b, boxes)) {
          costs[i] = next
          previous[i] = best
        }
      }
    }
  }
  const visible = search()
  if (visible.length) return visible
  const rows = new Set([start.y, end.y, ...boxes.flatMap((b) => [b.top, b.bottom])])
  for (const y of rows) {
    if (y < bounds.top || y > bounds.bottom) continue
    for (const side of [-1, 1]) {
      const x = side < 0 ? bounds.left : bounds.right
      if (clear({ x, y }, { x, y }, boxes)) {
        points.push({ x, y }, { x: x + side * (width + 2), y })
      }
    }
  }
  return search()
}
