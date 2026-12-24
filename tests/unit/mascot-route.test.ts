import { expect, test } from 'vitest'
import { route } from '../../src/lib/motion/route'

const bounds = { left: 0, top: 0, right: 300, bottom: 400 }
const start = { x: 90, y: 40 }
const end = { x: 180, y: 300 }
const card = { left: 50, top: 100, right: 250, bottom: 200 }

test('the tabby takes an unobstructed diagonal directly', () => {
  expect(route(start, end, [], bounds, 60)).toEqual([end])
})

test('the tabby walks around a card before considering an exit', () => {
  expect(route(start, end, [card], bounds, 60)).toEqual([{ x: 50, y: 100 }, { x: 50, y: 200 }, end])
})

test('a full-width barrier requires a complete exit before changing rows', () => {
  const wall = { ...card, left: -50, right: 350 }
  for (const [from, to] of [
    [start, end],
    [end, start],
  ]) {
    const path = route(from, to, [wall], bounds, 60)
    const [exit, entry] = path.filter((point) => point.x < bounds.left || point.x > bounds.right)
    expect(exit.x <= -60 || exit.x >= 360).toBe(true)
    expect(entry.x).toBe(exit.x)
    expect(exit.y).toBe(from.y < to.y ? wall.top : wall.bottom)
    expect(entry.y).toBe(from.y < to.y ? wall.bottom : wall.top)
    expect(path.at(-1)).toEqual(to)
  }
})

test('no path enters occupied space', () => {
  expect(route(start, { x: 160, y: 150 }, [card], bounds, 60)).toEqual([])
})

test('the tabby comes back into the open space between two barriers', () => {
  const walls = [80, 230].map((top) => ({ left: -50, right: 350, top, bottom: top + 45 }))
  const path = route(start, end, walls, bounds, 60)
  expect(path.some((p) => p.x >= 0 && p.x <= 300 && p.y >= 125 && p.y <= 230)).toBe(true)
})
