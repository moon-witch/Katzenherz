import { route, distance, type Point, type Box } from './route'
import { pawprints } from './pawprints'

type Lane = { left: number; right: number; y: number }
const between = (min: number, max: number) => min + Math.random() * (max - min)

// Subtract every occupied rectangle across the cat's full height. The remaining
// intervals are safe for the entire walk, including both endpoints.
function openings(y: number, width: number, height: number, bounds: Box, obstacles: DOMRect[]) {
  const lanes: Lane[] = []
  let left = bounds.left + 5
  for (const box of obstacles) {
    if (box.bottom + 5 <= y || box.top - 5 >= y + height) continue
    const right = Math.min(bounds.right, box.left - width) - 5
    if (right > left) lanes.push({ left, right, y })
    left = Math.max(left, box.right + 5)
  }
  const right = bounds.right - 5
  if (right > left) lanes.push({ left, right, y })
  return lanes
}

export function wander(cat: HTMLElement) {
  const stage = cat.parentElement!
  const page = stage.parentElement!
  const trail = pawprints(cat)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let position: Point | undefined
  let path: Point[] = []
  let bounds: Box
  let width = 0
  let height = 0
  let boxes: Box[] = []
  let lanes: Lane[] = []
  let frame = 0
  let rest = 0
  let encounter = 0
  let previousTime = 0
  let lastScroll = scrollY
  let direction = 0
  let speed = 0
  let photoTrip = false
  let locked = false
  let destination: Lane | undefined
  let perch: Point | undefined
  const heart = page.querySelector('.keepsake')

  function measure() {
    const pageBox = page.getBoundingClientRect()
    // Extend the clipping layer through both gutters without widening the page.
    stage.style.left = -pageBox.left + 'px'
    stage.style.width = document.documentElement.clientWidth + 'px'
    cat.style.left = pageBox.left + 'px'
    width = cat.getBoundingClientRect().width
    height = cat.getBoundingClientRect().height
    bounds = {
      left: -pageBox.left,
      right: stage.clientWidth - pageBox.left - width,
      top: 0,
      bottom: pageBox.height - height,
    }
    const local = (element: Element) => {
      const box = element.getBoundingClientRect()
      // Measure the resting position even while a section is rising into view.
      const shift = getComputedStyle(element).translate.split(' ')[1]
      const dy = parseFloat(shift) || 0
      return new DOMRect(
        box.left - pageBox.left,
        box.top - pageBox.top - dy,
        box.width,
        box.height + Math.max(0, dy),
      )
    }
    const obstacles = Array.from(
      page.querySelectorAll(
        '.rapid, .photos, .photos button, .intro h1, .intro p, .intro a, .current, .more a, .mission h2, .mission > p, .points, .mission a, .people, .recovery, .keepsake, .closing h2, .closing p, .closing .intro-links, #arbeit h2, #arbeit > p, .places a, .highlights, :scope > a, :scope > p',
      ),
      local,
    ).filter((box) => box.width && box.height)
    const deck = page.querySelector('#deck')
    if (deck) {
      const area = local(deck)
      const picker = deck.querySelector('.browse')
      const hint = deck.querySelector('[role="status"]')
      const bottom = area.bottom
      let gapEnd = bottom
      if (picker && matchMedia('(min-width: 761px)').matches) {
        const cards = Array.from(deck.querySelectorAll('.post'), local)
        area.height = Math.max(...cards.map((card) => card.bottom)) - area.top
        obstacles.push(...Array.from(picker.querySelectorAll('button, a'), local))
      } else if (hint && matchMedia('(min-height: 481px)').matches) {
        // Keep both the photos above and the story below the swipe hint clear.
        const row = local(hint)
        area.height = row.top - area.top
        gapEnd = row.bottom + 5
        obstacles.push(new DOMRect(area.left, gapEnd, area.width, bottom - gapEnd))
      }
      if (hint && gapEnd > area.bottom) {
        const text = document.createRange()
        text.selectNodeContents(hint)
        const box = text.getBoundingClientRect()
        obstacles.push(
          new DOMRect(box.left - pageBox.left, area.bottom, box.width, gapEnd - area.bottom),
        )
      }
      obstacles.push(area)
    }
    if (heart) {
      const box = local(heart)
      perch = { x: box.left - width - 7, y: box.top + box.height / 2 - height * 0.68 }
    }
    obstacles.sort((a, b) => a.left - b.left)
    // Work in page coordinates. Expanding obstacles by the cat's dimensions
    // lets the route planner check the whole cat using its upper left corner.
    boxes = obstacles.map((b) => ({
      left: b.left - width - 4,
      right: b.right + 4,
      top: b.top - height - 4,
      bottom: b.bottom + 4,
    }))
    const rows = new Set(
      obstacles.flatMap((b) => [b.bottom + 6, b.top - height - 6, b.top + (b.height - height) / 2]),
    )
    lanes = [...rows]
      .filter((y) => y >= 0 && y <= bounds.bottom)
      .flatMap((y) => openings(y, width, height, bounds, obstacles))
      .filter((g) => g.right - g.left > 8)
      .map((g) => {
        // Use the gutters for passage, but rest within the content column
        // whenever it has enough space.
        const left = Math.max(5, g.left)
        const right = Math.min(pageBox.width - width - 5, g.right)
        return right - left > 32 ? { ...g, left, right } : g
      })
  }

  function paint(point: Point) {
    position = point
    cat.style.translate = point.x + 'px ' + point.y + 'px'
  }

  function settle() {
    speed = 0
    clearTimeout(rest)
    if (position && perch && distance(position, perch) < 1) {
      cat.style.setProperty('--facing', '1')
      cat.dataset.pose = 'sit'
      return
    }
    cat.dataset.pose = 'watch'
    rest = window.setTimeout(() => (cat.dataset.pose = 'nap'), between(5500, 9000))
  }

  function peek() {
    photoTrip = false
    locked = true
    clearTimeout(encounter)
    cat.dataset.pose = 'dive'
    rest = window.setTimeout(() => {
      cat.dataset.pose = 'peek'
      rest = window.setTimeout(() => {
        cat.dataset.pose = 'emerge'
        rest = window.setTimeout(() => {
          locked = false
          settle()
          // Read the latest scroll position once, after the entire trick.
          if (scrollY !== lastScroll) update()
        }, 240)
      }, 2700)
    }, 200)
  }

  function advance(time: number) {
    frame = 0
    if (!position || !path.length) return
    const dt = Math.max(0, Math.min(50, time - previousTime)) / 1000
    previousTime = time
    const next = path[0]
    const remaining = distance(position, next)
    const step = Math.min(remaining, speed * dt)
    if (Math.abs(next.x - position.x) > 1)
      cat.style.setProperty('--facing', next.x > position.x ? '1' : '-1')
    if (step >= remaining) {
      paint(next)
      path.shift()
    } else {
      paint({
        x: position.x + ((next.x - position.x) * step) / remaining,
        y: position.y + ((next.y - position.y) * step) / remaining,
      })
    }
    if (path.length) frame = requestAnimationFrame(advance)
    else if (photoTrip) peek()
    else settle()
  }

  function travel(to: Point, photo = false) {
    if (!position) return false
    const steps = route(position, to, boxes, bounds, width)
    if (!steps.length) return false
    clearTimeout(rest)
    path = steps
    photoTrip = photo
    let length = 0
    let last = position
    for (const point of path) {
      length += distance(last, point)
      last = point
    }
    const following = Math.abs(to.y - position.y) > 60
    speed = Math.max(
      photo || following ? 280 : 115,
      Math.min(600, length / (photo || following ? 1.4 : 2)),
    )
    cat.dataset.pose = speed > 200 ? 'run' : 'walk'
    if (!frame) {
      previousTime = performance.now()
      frame = requestAnimationFrame(advance)
    }
    return true
  }

  function update(photo?: HTMLImageElement) {
    if (reduced.matches || document.hidden || locked || !lanes.length) return
    const pageBox = page.getBoundingClientRect()
    const top = 85 - pageBox.top
    const bottom = innerHeight - pageBox.top - 76 - height
    const delta = scrollY - lastScroll
    lastScroll = scrollY
    if (delta) direction = Math.sign(delta)

    if (position && perch && perch.y >= top && perch.y + height <= bottom && !photo) {
      if (distance(path.at(-1) ?? position, perch) < 1) return
      if (travel(perch)) {
        destination = undefined
        return
      }
    }

    if (position && photo?.parentElement && photo.naturalWidth) {
      const box = photo.parentElement.getBoundingClientRect()
      const y = box.top - pageBox.top - height - 4
      if (y >= top && y <= bottom) {
        // Align the outer paw with the start of the straight edge at either corner.
        const left = Math.random() < 0.5
        const style = getComputedStyle(photo)
        const radius = parseFloat(left ? style.borderTopLeftRadius : style.borderTopRightRadius)
        const inset = radius + (24.5 / 120) * width // half the paw span in SVG units
        const center = left ? box.left + inset : box.right - inset
        const x = center - pageBox.left - width / 2
        if (travel({ x, y }, true)) {
          destination = undefined
          return
        }
      }
    }

    // Always track the latest viewport, even if the cat is several screens
    // behind. Only the destination changes; the cat stays in page coordinates.
    const focus = (top + bottom) / 2 + direction * (bottom - top) * 0.12
    const visible = lanes.filter((lane) => lane.y >= top && lane.y <= bottom)
    const candidates = visible.length ? visible : lanes
    const nearest = candidates.reduce((a, b) =>
      Math.abs(a.y - focus) < Math.abs(b.y - focus) ? a : b,
    )
    const nearby = candidates.filter(
      (l) => Math.abs(l.y - focus) <= Math.abs(nearest.y - focus) + 48,
    )
    if (!position) {
      const start = nearby[Math.floor(Math.random() * nearby.length)]
      paint({ x: between(start.left, start.right), y: start.y })
      destination = start
      settle()
      return
    }

    // Keep an existing target if it still fits the new scroll position.
    // This avoids jitter and repeating the route search on every scroll pixel.
    const goal = path.at(-1)
    if (
      goal &&
      photoTrip &&
      goal.y >= top &&
      goal.y <= bottom &&
      Math.abs(goal.y - focus) < (bottom - top) * 0.35
    )
      return
    const next =
      destination && nearby.includes(destination)
        ? destination
        : nearby[Math.floor(Math.random() * nearby.length)]
    if (goal && next === destination) return
    const sameRow =
      Math.abs(position.y - next.y) < 1 && position.x >= next.left && position.x <= next.right
    let x = Math.min(next.right, Math.max(next.left, position.x + between(-110, 110)))
    if (sameRow) {
      const forward = position.x - next.left < next.right - position.x
      const step = between(65, 210)
      x = forward ? Math.min(next.right, position.x + step) : Math.max(next.left, position.x - step)
    }
    if (travel({ x, y: next.y })) destination = next
  }

  function scroll() {
    if (cat.dataset.pose === 'nap') {
      locked = true
      cat.dataset.pose = 'stretch'
      rest = window.setTimeout(() => {
        locked = false
        settle()
        update()
      }, 520)
      return
    }
    update()
  }

  function reset() {
    cancelAnimationFrame(frame)
    frame = 0
    clearTimeout(rest)
    clearTimeout(encounter)
    path = []
    locked = false
    destination = undefined
    photoTrip = false
    trail.clear()
    if (reduced.matches || document.hidden) {
      delete cat.dataset.pose
      position = undefined
      return
    }
    measure()
    const here = position
    if (
      here &&
      here.y <= bounds.bottom &&
      here.x <= bounds.right &&
      here.x >= bounds.left &&
      !boxes.some((b) => here.x > b.left && here.x < b.right && here.y > b.top && here.y < b.bottom)
    ) {
      settle()
      return
    }
    position = undefined
    delete cat.dataset.pose
    update()
  }

  // Only react while idle so a glance never interrupts a trip or a trick.
  let glanceUntil = 0
  function glance(x: number, y: number, duration: number) {
    if (cat.dataset.pose !== 'watch' || performance.now() < glanceUntil) return
    const box = cat.getBoundingClientRect()
    if (box.bottom < 0 || box.top > innerHeight) return
    glanceUntil = performance.now() + duration
    cat.style.setProperty('--facing', x < box.left + box.width / 2 ? '-1' : '1')
    cat.style.setProperty('--tilt', y < box.top ? '-12deg' : '10deg')
    cat.dataset.pose = 'glance'
    clearTimeout(rest)
    rest = window.setTimeout(settle, 850)
  }
  function pointer(event: PointerEvent) {
    if (event.pointerType === 'mouse' && Math.random() < 0.025)
      glance(event.clientX, event.clientY, 12000)
  }
  function card(event: AnimationEvent) {
    if (event.animationName !== 'kh-draw' || !(event.target instanceof Element)) return
    const card = event.target.getBoundingClientRect()
    glance(card.left + card.width / 2, card.top + card.height / 2, 950)
  }
  page.addEventListener('pointermove', pointer)
  page.addEventListener('animationstart', card)
  const resize = new ResizeObserver(reset)
  resize.observe(page)
  resize.observe(cat)
  function viewportChanged() {
    if (stage.clientWidth !== document.documentElement.clientWidth) reset()
    else update()
  }
  window.addEventListener('resize', viewportChanged)
  const photos = new IntersectionObserver(
    (entries) => {
      const entering = entries.filter((e) => e.isIntersecting && e.intersectionRatio >= 0.15)
      if (!entering.length || reduced.matches || locked) return
      const photo = entering[Math.floor(Math.random() * entering.length)].target as HTMLImageElement
      clearTimeout(encounter)
      encounter = window.setTimeout(() => update(photo), 700)
    },
    { threshold: 0.15 },
  )
  page.querySelectorAll('.places img').forEach((img) => photos.observe(img))
  window.addEventListener('scroll', scroll, { passive: true })
  reduced.addEventListener('change', reset)
  document.addEventListener('visibilitychange', reset)
  return () => {
    page.removeEventListener('pointermove', pointer)
    page.removeEventListener('animationstart', card)
    resize.disconnect()
    window.removeEventListener('resize', viewportChanged)
    photos.disconnect()
    window.removeEventListener('scroll', scroll)
    reduced.removeEventListener('change', reset)
    document.removeEventListener('visibilitychange', reset)
    cancelAnimationFrame(frame)
    clearTimeout(rest)
    clearTimeout(encounter)
    trail.destroy()
  }
}
