<script lang="ts">
  import { giving } from './giving'
  import type { Cat } from './server/catalogue'
  import { messages, gallery, type Locale } from './i18n'
  import { mediaURL } from './profile'
  import { tick } from 'svelte'
  let {
    cats,
    active,
    locale,
    choose,
  }: { cats: Cat[]; active: Cat; locale: Locale; choose: (id: string) => void } = $props()
  let t = $derived(messages[locale])
  let g = $derived(gallery[locale])
  let front = $derived(cats.indexOf(active))
  let deck: HTMLElement
  let drag: { x: number; y: number; id: number; limit: number } | undefined
  let ignore = false
  function turn(direction: number) {
    choose(cats[(front + direction + cats.length) % cats.length].id)
  }
  async function key(e: KeyboardEvent) {
    if (
      !deck.contains(document.activeElement) ||
      cats.length < 2 ||
      e.altKey ||
      e.metaKey ||
      e.ctrlKey ||
      !['ArrowLeft', 'ArrowRight'].includes(e.key)
    )
      return
    e.preventDefault()
    const focus = document.activeElement?.matches('.printLink')
      ? '.printLink'
      : document.activeElement?.matches('.copy button')
        ? '.copy button'
        : document.activeElement?.matches('.copy a')
          ? '.copy a'
          : ''
    turn(e.key === 'ArrowRight' ? 1 : -1)
    await tick()
    if (focus) deck.querySelector<HTMLElement>('.front ' + focus)?.focus({ preventScroll: true })
  }
  function start(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0) return
    ignore = false
    const link = e.currentTarget as HTMLElement
    drag = {
      x: e.clientX,
      y: e.clientY,
      id: e.pointerId,
      limit: Math.min(68, link.offsetWidth * 0.16),
    }
    link.setPointerCapture(e.pointerId)
  }
  function end(e: PointerEvent) {
    if (drag?.id !== e.pointerId) return
    const x = e.clientX - drag.x,
      y = e.clientY - drag.y
    ignore = Math.hypot(x, y) >= 7
    if (cats.length > 1 && Math.abs(x) > Math.abs(y) && Math.abs(x) > drag.limit)
      turn(x < 0 ? 1 : -1)
    drag = undefined
  }
  function cancel() {
    if (drag) {
      drag = undefined
      ignore = true
    }
  }
</script>

<svelte:window onkeydown={key} />
<section bind:this={deck} aria-label={t.cats}>
  <div class="stack">
    {#each cats as cat, i (cat.id)}
      <div
        class={[
          'post',
          i === front ? 'front' : (i + cats.length - front) % cats.length === 1 ? 'right' : 'left',
        ]}
      >
        {#if i !== front}
          <button
            type="button"
            class="paperTurn"
            tabindex="-1"
            aria-label={(cat.name || t.colony) + ' · ' + cat.location}
            onclick={() => choose(cat.id)}
          ></button>
        {/if}
        <a
          class="printLink"
          href={'/' + locale + '/katzen/' + cat.id}
          draggable="false"
          tabindex={i === front ? 0 : -1}
          onpointerdown={start}
          onpointerup={end}
          onpointercancel={cancel}
          onlostpointercapture={cancel}
          onclick={(e) => {
            if (ignore && e.detail) {
              e.preventDefault()
              ignore = false
            } else if (i !== front) {
              e.preventDefault()
              choose(cat.id)
            }
          }}
        >
          <img
            draggable="false"
            src={mediaURL(cat.photo!)}
            alt={cat.alt ?? ''}
            lang={cat.language}
          />
          <span>{cat.name || t.colony} · {cat.location} ♡</span>
        </a>
        <div class="copy" inert={i !== front}>
          <h2>{cat.name || t.colony}</h2>
          {#if cat.language !== locale}<small>{t.fallback}</small>{/if}
          <p lang={cat.language}>{cat.personality || cat.story.split(/(?<=[.!?])\s/)[0]}</p>
          <p>{g.impact} <strong>{g.monthly}</strong></p>
          <a class="action" href={'/' + locale + '/patenschaft/' + cat.id}
            >{giving[locale].sponsor}</a
          >
          <a href={'/' + locale + '/katzen/' + cat.id}>{g.profile} →</a>
          <form method="POST">
            <input type="hidden" name="id" value={cat.id} /><button
              name={cat.saved ? 'remove' : 'save'}
              >{cat.saved ? '♥ ' + t.remove : '♡ ' + t.save}</button
            >
          </form>
        </div>
      </div>
    {/each}
    {#if cats.length > 1}
      <button class="arrow prev" aria-label={g.previous} onclick={() => turn(-1)}>←</button>
      <button class="arrow next" aria-label={g.next} onclick={() => turn(1)}>→</button>
    {/if}
  </div>
  {#if cats.length > 1}
    <div class="picker">
      {#each cats as cat (cat.id)}<button
          aria-pressed={cat.id === active.id}
          onclick={() => choose(cat.id)}>{cat.name || t.colony} · {cat.location}</button
        >{/each}
    </div>
    <span role="status">{active.name || t.colony} · {front + 1} / {cats.length}</span>
  {/if}
</section>

<style>
  section {
    margin: 2rem auto 3rem;
    position: relative;
  }
  .stack {
    display: grid;
    position: relative;
    isolation: isolate;
    padding: 0 7%;
  }
  .post {
    grid-area: 1/1;
    display: grid;
    grid-template-columns: 46% 54%;
    align-items: center;
    background: var(--kh-palette-cream);
    border-radius: 18px;
    padding: 4%;
    box-shadow: 0 6px 20px #39261526;
    transition: transform 0.32s ease;
  }
  .paperTurn,
  .paperTurn:hover {
    position: absolute;
    inset: 0;
    background: transparent;
    width: 100%;
    border-radius: 18px;
  }
  .front {
    z-index: 2;
  }
  .right {
    transform: translateX(5%) rotate(4deg);
    background: var(--kh-palette-blush);
  }
  .left {
    transform: translateX(-5%) rotate(-4deg);
    background: var(--kh-palette-sage);
  }
  .copy {
    padding-left: 10%;
  }
  .copy[inert] {
    visibility: hidden;
  }
  .printLink {
    display: grid;
    align-content: center;
    transform: rotate(-2.5deg);
    background: white;
    box-shadow: 0 5px 14px #39261529;
    text-align: center;
    padding: 4%;
    touch-action: pan-y pinch-zoom;
    user-select: none;
    font:
      700 1.65rem Caveat,
      cursive;
  }
  img {
    width: 100%;
    aspect-ratio: 1.18;
    object-fit: cover;
    pointer-events: none;
  }
  h2 {
    font-size: clamp(36px, 5vw, 68px);
  }
  button {
    color: var(--kh-palette-pine);
    background: white;
    min-width: 44px;
    width: auto;
    min-height: 44px;
  }
  button:hover,
  button[aria-pressed='true'] {
    color: white;
    background: var(--kh-palette-rose);
  }
  form {
    margin-top: 10px;
    justify-content: start;
  }
  .arrow {
    position: absolute;
    top: 50%;
    transform: translateY(-50%);
    z-index: 3;
    box-shadow: 0 2px 8px #39261533;
    font-size: 1.2rem;
  }
  .prev {
    left: 3%;
  }
  .next {
    right: 3%;
  }
  .picker {
    display: flex;
    justify-content: center;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 3rem;
  }
  [role='status'] {
    display: block;
    text-align: center;
    font-size: 0.9rem;
    margin-top: 10px;
  }
  @media (min-width: 761px) and (max-width: 980px) {
    .post {
      grid-template-columns: 43% 57%;
    }
    .stack {
      padding: 0 6.5%;
    }
    h2 {
      font-size: 36px;
    }
  }
  @media (max-width: 760px) {
    section {
      max-width: 480px;
      margin-top: 0;
    }
    .stack {
      padding: 0;
      grid-template-rows: auto auto;
    }
    .paperTurn {
      display: none;
    }
    .post {
      display: contents;
    }
    .printLink {
      grid-area: 1/1;
      width: 62%;
      margin: 7% auto;
      font-size: 1.1rem;
      z-index: 1;
      align-self: center;
      transition: transform 0.3s ease;
    }
    .front .printLink {
      z-index: 2;
    }
    .right .printLink {
      transform: translateX(25%) rotate(12deg) scale(0.92);
    }
    .left .printLink {
      transform: translateX(-25%) rotate(-12deg) scale(0.92);
    }
    .copy {
      grid-area: 2/1;
      padding: 1rem;
      background: var(--kh-palette-cream);
      border-radius: 16px;
    }
    .arrow {
      grid-area: 1/1;
      position: relative;
      align-self: center;
      top: 0;
      transform: none;
      padding: 8px;
    }
    .prev {
      justify-self: start;
      left: 0;
    }
    .next {
      justify-self: end;
      right: 0;
    }
    .picker {
      margin-top: 12px;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .post,
    .printLink {
      transition: none;
    }
  }
</style>
