<script lang="ts">
  import './motion/postcards.css'
  import { routePrefix } from '$lib/routePrefix'
  import { journey } from './journey'
  import Stamp from './Stamp.svelte'
  import Icon from './Icon.svelte'
  import Favourite from './Favourite.svelte'
  import { discovery } from './discovery'
  import { giving } from './giving'
  import type { Cat } from './server/catalogue'
  import { messages, gallery, type Locale } from './i18n'
  import { mediaURL } from './profile'
  import { tick, type Snippet } from 'svelte'
  let {
    home = false,
    secondary,
    cats,
    active,
    locale,
    choose,
  }: {
    home?: boolean
    secondary?: Snippet
    cats: Cat[]
    active: Cat
    locale: Locale
    choose: (id: string) => void
  } = $props()
  let j = $derived(journey[locale])
  let t = $derived(messages[locale])
  let d = $derived(discovery[locale])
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
<section id="deck" tabindex="-1" class={{ home }} bind:this={deck} aria-label={t.cats}>
  <div class="stack">
    {#each cats as cat, i (cat.id)}
      <div
        role="group"
        aria-label={(cat.name || t.colony) + ' · ' + cat.location}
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
          'post turn-card',
          i === front ? 'front' : (i + cats.length - front) % cats.length === 1 ? 'right' : 'left',
        ]}
      >
        {#if i !== front}
          <button
            type="button"
            class="paperTurn"
            aria-hidden="true"
            tabindex="-1"
            aria-label={(cat.name || t.colony) + ' · ' + cat.location}
            onclick={() => pick(i)}
          ></button>
        {/if}
        <a
          class={[
            'printLink turn-card',
            home && i === front && (direction ? 'draw-card' : 'settle-print'),
          ]}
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
            {cat.location}
            <Icon name="heart" size={17} /></span
          >
          {#if i === front}<Stamp city={cat.location} />{/if}
        </a>
        <div
          class={{
            'story-entry': home && i === front,
            copy: true,
            translated: cat.language !== locale,
          }}
          inert={i !== front}
        >
          {#snippet title()}<span lang={cat.headline ? cat.language : locale}
              >{cat.headline ? cat.headline : cat.location + ' ·'}</span
            > <em>{cat.name || t.colony}</em>{/snippet}
          {#if home && i === front}<h1>{@render title()}</h1>{:else}<h2>{@render title()}</h2>{/if}
          {#if cat.language !== locale}<small>{t.fallback}</small>{/if}
          <p lang={cat.language}>{cat.personality || cat.story.split(/(?<=[.!?])\s/)[0]}</p>
          <div class="sender">
            {#if cat.caregiver && locale.startsWith('de')}Aus dem Alltag von {cat.caregiver} in {cat.location}{:else}{cat.caregiver
                ? cat.caregiver + ' ·'
                : d.sender}
              {cat.location}{/if}
          </div>
          <strong>{g.impact}</strong>
          <a class="action" href={routePrefix() + '/patenschaft/' + cat.id}
            ><Icon name="heart" />{cat.name ? j.support(cat.name) : giving[locale].sponsor}</a
          >
          <small><b>{g.monthly}</b> · {j.updates}</small>
          <div class="read">
            <a href={routePrefix() + '/katzen/' + cat.id}>{j.story} <Icon name="arrow" /></a>
            <Favourite {cat} {locale} />
          </div>
        </div>
      </div>
    {/each}
    {#if cats.length > 1}
      <button class="arrow prev" aria-label={g.previous} onclick={() => turn(-1)}
        ><Icon name="left" /></button
      >
      <button class="arrow next" aria-label={g.next} onclick={() => turn(1)}
        ><Icon name="arrow" /></button
      >
    {/if}
    {#if cats.length > 1 || secondary}
      <div class="browse">
        {#if cats.length > 1}
          <div class="picker">
            {#each cats as cat, i (cat.id)}<button
                aria-pressed={cat.id === active.id}
                aria-label={(cat.name || t.colony) + ' · ' + cat.location}
                onclick={() => pick(i)}
                ><img alt="" src={mediaURL(cat.photo!, false, 480)} /><span
                  >{cat.name || t.colony}</span
                ></button
              >{/each}
          </div>
        {/if}
        {@render secondary?.()}
      </div>
    {/if}
    {#if cats.length > 1}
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
    touch-action: pan-y pinch-zoom;
    grid-area: 1/1;
    display: grid;
    grid-template-columns: 46% 54%;
    position: relative;
    min-width: 0;
    background: var(--kh-surface-deck);
    border-radius: 12px;
    box-shadow: var(--kh-shadow-deck);
    border: 1px solid var(--kh-border-panel);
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
  h1,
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
  .browse {
    display: contents;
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
    h1,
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
    h1,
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
    h1,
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

  .home {
    margin: var(--kh-space-16) auto 20px;
  }
  h1,
  h2 {
    font-family: var(--kh-family-display);
    color: inherit;
  }
  .printLink img {
    object-fit: cover;
  }
  @media (min-width: 761px) {
    .home .copy {
      min-height: 498px;
      padding-block: 20px 14px;
    }
    .home .stack {
      padding-top: 32px;
    }
    .home .picker {
      margin: 0;
    }
    .home .browse {
      grid-area: 2/1;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 10px 18px;
      margin-top: 34px;
    }
    .home h1,
    .home h2 {
      margin-top: 4px;
      font-size: clamp(35px, 4.14vw, 60px);
    }
    .home .read {
      padding-top: 5px;
    }
    .home [role='status'] {
      margin-top: 3px;
    }
  }
  @media (min-width: 1151px) {
    .home {
      overflow: visible;
    }
  }
  @media (min-width: 1151px) and (max-height: 940px) {
    .home .copy {
      min-height: 418px;
      padding-block: 12px 8px;
    }
    .home .stack {
      padding-top: 28px;
    }
    .home h1,
    .home h2 {
      margin: 4px 0;
      font-size: 46px;
    }
    .home .translated :is(h1, h2) {
      font-size: 38px;
    }
    .home strong {
      line-height: 1.28;
    }
    .home .browse {
      margin-top: var(--kh-space-24);
    }
    .home {
      margin-bottom: var(--kh-space-8);
    }
    .home .sender,
    .home .action {
      margin-block: 6px;
    }
  }
  @media (max-width: 1150px) {
    .home {
      margin-top: 0;
    }
  }
  @media (max-width: 760px) {
    .home .copy {
      padding: 6px 0 9px;
    }
    .home .stack:before {
      aspect-ratio: 1.35;
    }
    .home .printLink {
      width: 67%;
      height: 77%;
    }
    .home .sender {
      margin: 5px 0 0;
    }
    .home strong {
      display: none;
    }
    .home .action {
      min-height: 44px;
      padding-block: 8px;
      margin: 8px 0;
    }
    .home small {
      margin: 0;
      font-size: 13px;
    }
    .home .read {
      padding-top: 3px;
    }
    .home p {
      line-height: 1.4;
    }
    .home [role='status'] {
      margin-top: 3px;
    }
  }
  @media (max-width: 760px) and (min-height: 481px) and (prefers-reduced-motion: no-preference) {
    .home [role='status'] {
      display: flex;
      align-items: center;
      justify-content: center;
      justify-self: center;
      max-width: calc(100vw - 150px);
      min-height: 48px;
    }
  }
  .printLink :global(.seal) {
    right: 0;
    bottom: 0;
  }
  .home .read {
    border-top: 1px dashed var(--kh-border-panel);
    margin-top: 8px;
  }
  .home h1,
  .home h2 {
    text-wrap: balance;
  }
  .home p {
    text-wrap: pretty;
  }
  .home .picker [aria-pressed='true'] {
    background: var(--kh-palette-petal);
    box-shadow: inset 0 0 0 1px var(--kh-border-selected);
  }
  .home .sender {
    color: #52593e;
  }
  @media (max-width: 760px) {
    .home .stack:before {
      aspect-ratio: 1.32;
    }
    .home h1,
    .home h2 {
      max-width: 9em;
    }
    .home .action {
      min-height: 48px;
    }
    .home .read {
      margin-top: 6px;
    }

    .home .sender {
      font-size: clamp(17px, 5vw, 20px);
    }
  }
  @media (max-width: 360px) {
    .picker button span {
      display: none;
    }
    .picker {
      margin-inline: 44px;
    }
  }
  /* Keep photo, controls and story together on short landscape phones. */
  @media (min-width: 600px) and (max-width: 760px) and (max-height: 480px) {
    section.home {
      max-width: none;
    }
    .home .stack {
      grid-template-columns: 46% minmax(0, 1fr);
      grid-template-rows: auto auto auto 1fr;
      gap: 0 5%;
      padding: 0 3% 0 2%;
    }
    .home .copy {
      grid-area: 1/2/5/3;
      justify-content: flex-start;
      padding-block: 14px;
    }
    .home .stack::before {
      aspect-ratio: 1.28;
    }
    .home .picker span {
      display: none;
    }
    .home .picker {
      margin: 0 44px;
    }
    .home .printLink {
      font-size: 16px;
    }
    .home h1,
    .home h2 {
      font-size: 28px;
    }
  }
</style>
