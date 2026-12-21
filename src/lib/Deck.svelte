<script lang="ts">
  import Stamp from './Stamp.svelte'
  import Icon from './Icon.svelte'
  import Favourite from './Favourite.svelte'
  import { discovery } from './discovery'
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
  let d = $derived(discovery[locale])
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
        : document.activeElement?.matches('.copy .action')
          ? '.copy .action'
          : document.activeElement?.matches('.read a')
            ? '.read a'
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
          <span>{cat.name || t.colony} · {cat.location} <Icon name="heart" size={17} /></span>
          {#if i === front}<Stamp city={cat.location} />{/if}
        </a>
        <div class="copy" inert={i !== front}>
          <h2>{d.moment} <em>{cat.name || t.colony}</em></h2>
          {#if cat.language !== locale}<small>{t.fallback}</small>{/if}
          <p lang={cat.language}>{cat.personality || cat.story.split(/(?<=[.!?])\s/)[0]}</p>
          <div class="sender">{d.sender} {cat.location}</div>
          <strong>{g.impact}</strong>
          <a class="action" href={'/' + locale + '/patenschaft/' + cat.id}
            ><Icon name="heart" />{giving[locale].sponsor}</a
          >
          <small>{g.monthly}</small>
          <div class="read">
            <a href={'/' + locale + '/katzen/' + cat.id}>{g.profile} <Icon name="arrow" /></a>
            <Favourite {cat} {locale} />
          </div>
        </div>
      </div>
    {/each}
    {#if cats.length > 1}
      <button class="arrow prev" aria-label={g.previous} onclick={() => turn(-1)}>←</button>
      <button class="arrow next" aria-label={g.next} onclick={() => turn(1)}>→</button>
      <div class="picker">
        {#each cats as cat (cat.id)}<button
            aria-pressed={cat.id === active.id}
            aria-label={(cat.name || t.colony) + ' · ' + cat.location}
            onclick={() => choose(cat.id)}
            ><img alt="" src={mediaURL(cat.photo!, false, 480)} /><span>{cat.name || t.colony}</span
            ></button
          >{/each}
      </div>
      <span role="status"
        ><span class="sr">{active.name || t.colony} · {front + 1} / {cats.length}</span
        >‹　{d.move}　›</span
      >
    {/if}
  </div>
</section>

<style>
  section {
    margin: -30px auto 24px;
    overflow: clip;
    overflow-clip-margin: 12px;
  }
  .stack {
    display: grid;
    position: relative;
    isolation: isolate;
    padding: clamp(34px, 3.3vw, 48px) 7% 0;
  }
  .post {
    grid-area: 1/1;
    display: grid;
    grid-template-columns: 46% 54%;
    position: relative;
    min-width: 0;
    background: var(--kh-surface-deck);
    border-radius: 12px;
    box-shadow: var(--kh-shadow-deck);
    border: 1px solid var(--kh-border-panel);
    transition: transform var(--kh-motion-turn) var(--kh-motion-deck);
  }
  .paperTurn,
  .paperTurn:hover {
    position: absolute;
    inset: 0;
    background: transparent;
    border-radius: 12px;
  }
  .front {
    z-index: 2;
  }
  .right {
    transform: translateX(5%) rotate(4deg);
    background: var(--kh-surface-deck-right);
  }
  .left {
    transform: translateX(-5%) rotate(-4deg);
    background: var(--kh-surface-deck-left);
  }
  .printLink {
    position: relative;
    display: block;
    transform: rotate(-2.5deg);
    background: var(--kh-surface-photo);
    box-shadow: var(--kh-shadow-pinned);
    border-radius: 3px;
    touch-action: pan-y pinch-zoom;
    user-select: none;
    align-self: center;
    height: 87%;
    margin: 0 2% 0 7%;
    font: 600 var(--kh-size-caption)/1 var(--kh-family-hand);
  }
  .printLink img {
    width: 95%;
    height: 84%;
    position: absolute;
    inset: 2.5% 2.5% auto;
    object-fit: cover;
    pointer-events: none;
  }
  .printLink span {
    position: absolute;
    bottom: 0;
    width: 100%;
    height: 13%;
    padding-right: 14%;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
  }
  .printLink span :global(svg) {
    color: var(--kh-text-accent);
  }
  .printLink:before {
    content: '';
    position: absolute;
    inset: -2% 34% auto;
    width: 32%;
    height: 7%;
    background: #dfc092a6;
    transform: rotate(5deg);
    z-index: 1;
  }
  .copy {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    padding: 30px 8% 18px 7%;
    min-width: 0;
    min-height: 530px;
    justify-content: center;
  }
  .copy[inert] {
    visibility: hidden;
  }
  h2 {
    font-size: var(--kh-size-deck);
    line-height: 1.04;
    margin: 12px 0 15px;
    letter-spacing: var(--kh-tracking-display);
  }
  p {
    font-size: clamp(16px, 1.3vw, 19px);
    margin: 0;
  }
  .sender {
    margin: 10px 0 16px;
    font: 600 clamp(21px, 1.86vw, 27px)/1 var(--kh-family-hand);
  }
  .action {
    width: auto;
    gap: 8px;
    margin: 10px 0 6px;
    padding: 12px 24px;
    font-size: 17px;
  }
  small {
    font-size: 14px;
  }
  .read {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: auto;
    border-top: 1px dashed var(--kh-border-divider);
    padding-top: 10px;
    position: relative;
    top: 6px;
  }
  .read a {
    gap: 6px;
    color: var(--kh-text-accent);
  }
  .arrow,
  .picker button {
    width: auto;
    min-width: 44px;
    min-height: 44px;
    background: var(--kh-surface-photo);
    color: inherit;
    border: 1px solid var(--kh-border-panel);
    padding: 0;
  }
  .arrow {
    position: absolute;
    top: 45%;
    z-index: 5;
    box-shadow: var(--kh-shadow-floating);
    font-size: 20px;
  }
  .prev {
    left: 1%;
  }
  .next {
    right: 1%;
  }
  .picker {
    grid-area: 2/1;
    display: flex;
    justify-content: center;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 52px;
  }
  .picker button {
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 3px 12px 3px 3px;
    font-size: 14px;
  }
  .picker img {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    object-fit: cover;
  }
  .picker [aria-pressed='true'],
  .picker button:hover,
  .arrow:hover {
    border-color: var(--kh-border-selected);
    color: var(--kh-text-accent);
  }
  [role='status'] {
    grid-area: 3/1;
    text-align: center;
    font-size: 14px;
    margin-top: 6px;
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  @media (max-width: 1020px) {
    section {
      margin-top: -6px;
    }
  }
  @media (min-width: 761px) and (max-width: 980px) {
    .post {
      grid-template-columns: 43% 57%;
    }
    .stack {
      padding-inline: 6.5%;
    }
    h2 {
      font-size: 36px;
    }
    .printLink {
      height: 74%;
      font-size: 18px;
    }
  }
  @media (min-width: 761px) and (max-height: 820px) {
    .copy {
      padding-block: 22px 12px;
      min-height: 440px;
    }
    h2 {
      font-size: clamp(36px, 3.6vw, 52px);
    }
    .action {
      min-height: 48px;
    }
  }
  @media (max-width: 760px) {
    section {
      max-width: 480px;
      background: var(--kh-surface-deck);
      border-radius: 18px;
    }
    .stack {
      padding: 0 5%;
      grid-template-columns: minmax(0, 1fr);
    }
    .stack:before {
      content: '';
      grid-area: 1/1;
      aspect-ratio: 1.48;
      width: 100%;
    }
    .paperTurn,
    .printLink:before {
      display: none;
    }
    .post {
      display: contents;
    }
    .printLink {
      grid-area: 1/1;
      width: 62%;
      height: 78%;
      margin: auto;
      font-size: clamp(15px, 4.4vw, 20px);
      z-index: 1;
      box-shadow: var(--kh-shadow-print);
      transition: transform var(--kh-motion-turn) var(--kh-motion-deck);
    }
    .printLink span {
      padding-right: 16%;
      font-size: 0.87em;
      text-align: center;
    }
    .printLink span :global(svg) {
      display: none;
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
      grid-area: 4/1;
      padding: 10px 0 18px;
      min-height: 0;
    }
    h2 {
      font-size: var(--kh-size-deck-phone);
      margin: 5px 0 10px;
    }
    .sender {
      font-size: 20px;
      margin-block: 8px;
    }
    strong {
      font-size: 14px;
    }
    .action {
      width: 100%;
      font-size: 16px;
      padding-inline: 8px;
    }
    small {
      align-self: center;
      margin-bottom: 12px;
    }
    .arrow {
      position: relative;
      grid-area: 2/1;
      align-self: center;
      top: 0;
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
      margin: 0 46px;
      gap: 4px;
    }
    .picker button {
      padding: 3px;
    }
    .picker button:not([aria-pressed='true']) span {
      display: none;
    }
    .picker span {
      max-width: 16vw;
      padding-right: 4px;
    }
  }
</style>
