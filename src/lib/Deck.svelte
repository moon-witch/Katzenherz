<script lang="ts">
  import { placeName } from '$lib/places'
  import { priceText } from '$lib/giving'
  import { page } from '$app/state'
  import './motion/postcards.css'
  import { routePrefix } from '$lib/routePrefix'
  import { journal } from './homeJournal'
  import { journey } from './journey'
  import Stamp from './Stamp.svelte'
  import Icon from './Icon.svelte'
  import Favourite from './Favourite.svelte'
  import { giving } from './giving'
  import type { Cat } from './server/catalogue'
  import { messages, gallery, type Locale } from './i18n'
  import { mediaURL } from './profile'
  import { tick, type Snippet } from 'svelte'
  let {
    secondary,
    member,
    cats,
    active,
    locale,
    choose,
  }: {
    member: boolean
    secondary?: Snippet
    cats: Cat[]
    active: Cat
    locale: Locale
    choose: (id: string) => void
  } = $props()
  let j = $derived(journey[locale])
  let t = $derived(messages[locale])
  let g = $derived(gallery[locale])
  let front = $derived(cats.indexOf(active))
  let deck: HTMLElement
  let drag: { x: number; y: number; id: number; limit: number } | undefined
  let ignore = false
  let direction = $state(0)
  function pick(index: number, step = index === (front + 1) % cats.length ? 1 : -1) {
    if (index === front) return
    direction = step
    choose(cats[index].id)
  }
  function turn(direction: number) {
    pick((front + direction + cats.length) % cats.length, direction)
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
<section id="deck" tabindex="-1" class="home" bind:this={deck} aria-label={t.cats}>
  <div class="stack">
    {#each cats as cat, i (cat.id)}
      <div
        role="group"
        aria-label={(cat.name || t.colony) + ' · ' + placeName(cat.location, locale)}
        onpointerdown={(e) => {
          if (
            i === front &&
            matchMedia('(min-width:761px)').matches &&
            !(e.target as Element).closest('a,button,input')
          )
            start(e)
        }}
        onpointerup={end}
        onpointercancel={cancel}
        onlostpointercapture={cancel}
        class={[
          'post',
          i === front ? 'front' : (i + cats.length - front) % cats.length === 1 ? 'right' : 'left',
        ]}
      >
        <a
          class={['printLink turn-card', i === front && (direction ? 'draw-card' : 'settle-print')]}
          style:--direction={direction}
          aria-hidden={i !== front}
          href={routePrefix() + '/katzen/' + cat.id}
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
              pick(i)
            }
          }}
        >
          <img
            draggable="false"
            src={mediaURL(cat.photo!)}
            srcset={mediaURL(cat.photo!, false, 480) + ' 480w, ' + mediaURL(cat.photo!) + ' 1200w'}
            sizes="(max-width:760px) 90vw, 600px"
            width="1200"
            height="1000"
            alt={cat.alt ?? ''}
            lang={cat.language}
          />
          <span
            >{cat.name || t.colony}
            {locale.startsWith('de') ? 'in' : '·'}
            {placeName(cat.location, locale)}
          </span>
          {#if i === front}<Stamp city={placeName(cat.location, locale)} />{/if}
        </a>
        <div
          class={{
            'story-entry': i === front,
            copy: true,
          }}
          inert={i !== front}
        >
          <span class="identity">{journal[locale].identity}</span>
          {#snippet title()}<span lang={cat.headline ? cat.language : locale}
              >{cat.headline ? cat.headline : placeName(cat.location, locale) + ' ·'}</span
            > <em>{cat.name || t.colony}</em>{/snippet}
          {#if i === front}<h1>{@render title()}</h1>{:else}<h2>{@render title()}</h2>{/if}
          {#if cat.language !== locale}<small>{t.fallback}</small>{/if}
          <p lang={cat.language}>{cat.personality || cat.story.split(/(?<=[.!?])\s/)[0]}</p>
          <div class="support">
            <a class="action" href={routePrefix() + '/patenschaft/' + cat.id}
              >{cat.name ? j.support(cat.name) : giving[locale].sponsor}</a
            >
            <Favourite {cat} {locale} />
          </div>
          <small><b>{priceText(g.monthly, page.data.currency)}</b> · {j.updates}</small>
          {#if !member}<small class="reassurance">{journal[locale].reassurance}</small>{/if}
          <div class="read">
            <a href={routePrefix() + '/katzen/' + cat.id}
              >{j.story} <Icon name="arrow" size={16} /></a
            >
            {#if i === front}{@render secondary?.()}{/if}
          </div>
        </div>
      </div>
    {/each}
    {#if cats.length > 1}
      <div class="picker">
        <button class="arrow prev" aria-label={g.previous} onclick={() => turn(-1)}
          ><Icon name="left" size={19} /></button
        >
        {#each cats as cat, i (cat.id)}
          <button
            class="dot"
            aria-label={(cat.name || t.colony) + ' · ' + placeName(cat.location, locale)}
            aria-pressed={i === front}
            onclick={() => pick(i)}
          ></button>
        {/each}
        <button class="arrow next" aria-label={g.next} onclick={() => turn(1)}
          ><Icon name="arrow" size={19} /></button
        >
        <span class="sr" role="status">{active.name || t.colony} · {front + 1} / {cats.length}</span
        >
      </div>
    {/if}
  </div>
</section>

<style>
  .home {
    margin: 16px auto 0;
    background: var(--kh-surface-deck);
    border-radius: 22px;
  }
  .stack {
    display: grid;
    grid-template-columns: 46% minmax(0, 1fr);
    gap: 0 6%;
    padding: clamp(28px, 3.8vw, 56px) 5% clamp(20px, 2.4vw, 36px);
    isolation: isolate;
  }
  .post {
    grid-area: 1/1/3/3;
    display: grid;
    grid-template-columns: subgrid;
    grid-template-rows: subgrid;
    pointer-events: none;
    touch-action: pan-y pinch-zoom;
  }
  .front .copy {
    pointer-events: auto;
  }
  .printLink {
    z-index: 1;
    grid-area: 1/1;
    align-self: center;
    justify-self: center;
    width: 81%;
    aspect-ratio: 1.13;
    position: relative;
    display: block;
    pointer-events: auto;
    touch-action: pan-y pinch-zoom;
    user-select: none;
    transform: rotate(-2deg);
    background: var(--kh-surface-photo);
    box-shadow: var(--kh-shadow-print);
    border-radius: 4px;
    font: 600 clamp(17px, 1.9vw, 26px)/1 var(--kh-family-hand);
  }
  .front .printLink {
    z-index: 2;
  }
  .left .printLink {
    transform: translateX(-11%) rotate(-9deg) scale(0.93);
  }
  .right .printLink {
    transform: translateX(11%) rotate(9deg) scale(0.93);
  }
  .printLink img {
    width: 94%;
    height: 81%;
    position: absolute;
    inset: 3% 3% auto;
    object-fit: cover;
    pointer-events: none;
  }
  .printLink span {
    position: absolute;
    inset: auto 13% 0 2%;
    height: 16%;
    display: grid;
    place-items: center;
    text-align: center;
  }
  .printLink :global(.seal) {
    width: 20%;
    bottom: 0;
    right: 0;
    opacity: 0.72;
  }
  .front .printLink:before {
    content: '';
    position: absolute;
    inset: -2% 36% auto;
    height: 7%;
    background: #e4c69caa;
    rotate: 5deg;
    z-index: 1;
  }
  .copy {
    grid-area: 1/2/3/3;
    align-self: center;
    min-width: 0;
    padding-bottom: 12px;
    text-wrap: pretty;
  }
  .copy[inert] {
    visibility: hidden;
  }
  h1,
  h2 {
    margin: 0 0 18px;
    font: 400 var(--kh-size-deck)/1.12 var(--kh-family-display);
    letter-spacing: var(--kh-tracking-display);
    text-wrap: pretty;
    color: inherit;
  }
  h1 em,
  h2 em {
    font-size: var(--kh-size-accent);
  }
  p {
    font-size: var(--kh-size-reading);
    margin: 0;
    max-width: 45ch;
  }
  .support,
  .read,
  .read a,
  .picker {
    display: flex;
    align-items: center;
  }
  .support {
    gap: 12px;
    margin: 26px 0 10px;
  }
  .action {
    width: auto;
    min-height: 48px;
    padding: 10px 24px;
    text-align: center;
    font-size: var(--kh-size-body);
  }
  .reassurance {
    margin-top: 3px;
    font-size: var(--kh-size-small);
    color: #535d4d;
  }
  .support :global(button) {
    box-shadow: none;
    background: transparent;
    border: 1px solid var(--kh-border-panel);
  }
  small {
    font-size: var(--kh-size-small);
    display: block;
  }
  .read {
    flex-wrap: wrap;
    column-gap: 22px;
    margin-top: 6px;
    font-size: var(--kh-size-label);
  }
  .read a {
    gap: 5px;
    color: var(--kh-text-accent);
    min-height: 44px;
  }
  .picker {
    grid-area: 2/1;
    align-self: start;
    justify-self: center;
    z-index: 3;
    padding-top: clamp(16px, 1.8vw, 26px);
  }
  .picker button {
    background: transparent;
    border: none;
    padding: 0;
    min-height: 44px;
    width: 26px;
    color: var(--kh-text-primary);
    display: grid;
    place-items: center;
  }
  .picker .arrow {
    width: 44px;
    margin-inline: 4px;
  }
  .picker .arrow:hover {
    color: var(--kh-text-accent);
    background: var(--kh-surface-photo);
  }
  .dot::after {
    content: '';
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #d3c7b6;
  }
  .dot[aria-pressed='true']::after,
  .dot:hover::after {
    background: var(--kh-text-accent);
  }
  .dot[aria-pressed='true']::after {
    width: 18px;
    border-radius: 8px;
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  @media (max-width: 980px) {
    .stack {
      padding-inline: 4%;
      gap: 0 4%;
    }
    .action {
      font-size: var(--kh-size-body);
      padding-inline: 16px;
    }
    .read {
      column-gap: 14px;
      font-size: var(--kh-size-small);
    }
    .support {
      margin-top: 16px;
    }
    .printLink {
      width: 83%;
    }
  }
  @media (max-width: 760px) and (min-height: 481px), (max-width: 599px) {
    .home {
      max-width: 500px;
      margin-top: 0;
    }
    .stack {
      grid-template-columns: minmax(0, 1fr);
      padding: 24px 6% 12px;
    }
    .post {
      grid-area: 1/1/4/2;
    }
    .copy {
      grid-area: 3/1;
      padding: 5px 0 0;
    }
    h1,
    h2 {
      font-size: var(--kh-size-deck);
      margin-bottom: 12px;
    }
    .printLink {
      width: 82%;
      aspect-ratio: 1.29;
      font-size: clamp(16px, 4.7vw, 21px);
    }
    .action {
      flex: 1;
    }
    .read {
      margin-top: 4px;
      justify-content: space-between;
    }
    small {
      font-size: var(--kh-size-small);
    }
  }
  @media (min-width: 600px) and (max-width: 760px) and (max-height: 480px) {
    .home {
      margin: 0;
    }
    .stack {
      padding: 20px 4%;
      grid-template-columns: 40% minmax(0, 1fr);
    }
    h1,
    h2 {
      font-size: var(--kh-size-card);
      margin-bottom: 8px;
    }
    .copy {
      align-self: start;
    }
  }
  @media (max-width: 360px) {
    .read {
      font-size: var(--kh-size-small);
      column-gap: 8px;
    }
    .support {
      gap: 8px;
    }
    .action {
      padding-inline: 10px;
    }
  }
</style>
