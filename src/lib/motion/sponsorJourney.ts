import type { OnNavigate } from '@sveltejs/kit'
import './sponsorJourney.css'

const ease = 'cubic-bezier(.22,.74,.2,1)'
let dismiss: (() => void) | undefined
const px = (n: number) => n + 'px'
function position(box: DOMRect) {
  return {
    left: px(box.left + box.width / 2),
    top: px(box.top + box.height / 2),
    width: px(box.width),
    transform: 'translate(-50%, -50%)',
  }
}
function photoFrame(img: HTMLImageElement) {
  const style = getComputedStyle(img)
  // The bounding box includes rotation. Use the original dimensions for the print.
  return {
    ...position(img.getBoundingClientRect()),
    width: style.width,
    height: style.height,
    borderWidth: style.borderTopWidth,
    transform:
      'translate(-50%, -50%) ' + (style.transform === 'none' ? 'rotate(0deg)' : style.transform),
  }
}
function noteFrame(el: HTMLElement) {
  return { ...position(el.getBoundingClientRect()), fontSize: getComputedStyle(el).fontSize }
}

// SvelteKit has already resolved the next page (including any login redirect).
// Cover the outgoing page before it swaps, then land on the rendered portrait.
export async function sponsorJourney({ from, to, type }: OnNavigate) {
  dismiss?.()
  if (!from || !to || type === 'popstate' || matchMedia('(prefers-reduced-motion: reduce)').matches)
    return
  const choosing =
    (from.url.pathname.endsWith('/patenschaft') ||
      (from.params?.id && from.params.id === to.params?.animalId)) &&
    to.url.searchParams.get('auswahl') === '1'
  const continuing =
    (from.url.searchParams.get('auswahl') === '1' ||
      (from.url.pathname.endsWith('/anmelden') &&
        from.url.searchParams.get('sponsor') === to.params?.animalId)) &&
    to.url.searchParams.has('monthly')
  if (!choosing && !continuing) return
  const id = to.params?.animalId ?? to.url.searchParams.get('sponsor')
  if (!id) return
  const portraitSelector = '[data-sponsor-portrait="' + CSS.escape(id) + '"]'
  const selector = '[data-sponsor-source="' + CSS.escape(id) + '"] img'
  const source = choosing
    ? (document.querySelector<HTMLImageElement>('dialog[open] ' + selector) ??
      document.querySelector<HTMLImageElement>(selector))
    : document.querySelector<HTMLImageElement>(portraitSelector + ' img')
  if (!source?.naturalWidth) return

  const dialog = document.createElement('dialog')
  dialog.className = 'sponsor-flight'
  const veil = document.createElement('div')
  veil.className = 'veil'
  const photo = new Image()
  photo.src = source.currentSrc
  photo.alt = source.alt
  const note = document.createElement('div')
  note.className = 'greeting'
  const oldNote = source.parentElement?.querySelector('figcaption')
  Object.assign(photo.style, photoFrame(source))
  if (oldNote) {
    note.textContent = oldNote.textContent
    Object.assign(note.style, noteFrame(oldNote))
  } else note.style.opacity = '0'
  dialog.append(veil, photo, note)
  document.body.append(dialog)
  const controller = new AbortController()
  const signal = controller.signal
  const close = () => {
    if (signal.aborted) return
    controller.abort()
    for (const a of dialog.getAnimations({ subtree: true })) a.cancel()
    dialog.close()
    dialog.remove()
    dismiss = undefined
  }
  dismiss = close
  dialog.addEventListener('click', close, { signal })
  dialog.addEventListener('cancel', close, { signal })
  window.addEventListener('resize', close, { signal })
  window.addEventListener('pagehide', close, { signal })
  const timeout = setTimeout(close, 6000)
  signal.addEventListener('abort', () => clearTimeout(timeout))
  dialog.setAttribute('aria-label', source.alt || document.title)
  dialog.showModal()

  async function animate(el: HTMLElement, frames: Keyframe[], duration: number, easing = ease) {
    const animation = el.animate(frames, { duration, easing, fill: 'forwards' })
    await animation.finished
  }
  await animate(veil, [{ opacity: 0 }, { opacity: 1 }], 220).catch(close)
  async function arrive() {
    await new Promise(requestAnimationFrame)
    if (signal.aborted) return
    const destination = document.querySelector(portraitSelector)
    const target = destination?.querySelector('img')
    const caption = destination?.querySelector('figcaption')
    if (!target || !caption) return
    note.textContent = caption.textContent
    dialog.setAttribute('aria-label', caption.textContent ?? '')
    const width = dialog.clientWidth,
      height = dialog.clientHeight
    const side = Math.min(340, width * 0.7, height * 0.46)
    const center = height / 2 - (note.offsetHeight + 32) / 2
    if (choosing) {
      note.style.left = px(width / 2)
      note.style.top = px(center + side / 2 + 32 + note.offsetHeight / 2)
      note.style.transform = 'translate(-50%, -50%)'
      await animate(
        photo,
        [
          {},
          {
            left: px(width / 2),
            top: px(center),
            width: px(side),
            height: px(side),
            borderWidth: '8px',
            transform: 'translate(-50%, -50%) rotate(-3deg)',
          },
        ],
        630,
      )
      // Rock around the print's existing tilt while the greeting writes itself.
      await Promise.all([
        animate(
          photo,
          [
            { transform: 'translate(-50%, -50%) rotate(-3deg)', easing: 'ease-in-out' },
            {
              transform: 'translate(-50%, -50%) rotate(1deg)',
              offset: 0.34,
              easing: 'ease-in-out',
            },
            {
              transform: 'translate(-50%, -50%) rotate(-4.5deg)',
              offset: 0.72,
              easing: 'ease-in-out',
            },
            { transform: 'translate(-50%, -50%) rotate(-3deg)' },
          ],
          1500,
          'linear',
        ),
        animate(
          note,
          [
            { opacity: 0, clipPath: 'inset(0 100% 0 0)', translate: '0 7px' },
            { opacity: 1, clipPath: 'inset(0 -5% 0 -5%)', translate: '0 0' },
          ],
          510,
        ),
      ])
      if (signal.aborted) return
    }
    // On narrow layouts the greeting lands beside the photo. Give the print
    // a head start so it clears the text's path before the final ascent.
    const beside =
      choosing && caption.getBoundingClientRect().left > target.getBoundingClientRect().right
    const time = choosing ? 650 : 710
    const arc = choosing ? [] : [{ offset: 0.44, translate: '0 -14px', rotate: '3deg' }]
    await Promise.all([
      animate(
        photo,
        [
          { translate: '0 0', rotate: '0deg' },
          ...arc,
          { ...photoFrame(target), translate: '0 0', rotate: '0deg' },
        ],
        time,
      ),
      animate(
        note,
        [
          { opacity: 1 },
          ...(beside ? [{ offset: 0.21, top: note.style.top }] : []),
          { ...noteFrame(caption), opacity: 1 },
        ],
        time,
      ),
      animate(veil, [{ opacity: 1 }, { opacity: 1, offset: 0.46 }, { opacity: 0 }], time),
    ])
    dialog.classList.add('landed')
    await animate(dialog, [{ opacity: 1 }, { opacity: 0 }], 130)
  }
  return () => {
    if (!signal.aborted)
      void arrive()
        .catch(() => {})
        .finally(close)
  }
}
