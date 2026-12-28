<script lang="ts">
  import { placeName } from '$lib/places'
  import { coatLabels } from '$lib/coat'
  import { priceText } from '$lib/giving'
  import { page } from '$app/state'
  import RefreshResults from '$lib/components/public/RefreshResults.svelte'
  import { resultsNavigation } from '$lib/motion/scroll'

  import { liveSearch } from '$lib/navigation/liveSearch'
  import SearchHead from '$lib/SearchHead.svelte'
  import { labels as searchLabels } from '$lib/search'
  import { tick } from 'svelte'
  import Card from '$lib/components/public/Card.svelte'
  import { discovery } from '$lib/discovery'
  import { filters, messages } from '$lib/i18n'
  import { searchSuffix } from '$lib/navigation/browse'
  import { album } from '$lib/album'
  import Icon from '$lib/Icon.svelte'
  import { mediaURL } from '$lib/profile'
  import { journal } from '$lib/homeJournal'
  import { pressFeedback } from '$lib/motion/press'
  import { collapse } from '$lib/motion/collapse'
  import { reveal } from '$lib/motion/reveal'
  import '$lib/motion/album.css'
  import { onDestroy } from 'svelte'
  import { goto, afterNavigate, onNavigate } from '$app/navigation'
  import { navigating } from '$app/state'
  import { install } from '$lib/navigation/install'
  import SponsorSteps from '$lib/components/giving/SponsorSteps.svelte'
  import { supportFlow } from '$lib/supportFlow'
  import type { PageData } from './$types'
  let { data, sponsoring = false }: { data: PageData; sponsoring?: boolean } = $props()
  const flow = $derived(supportFlow[data.locale])
  let v = $derived(data.filters),
    l = $derived(data.locale),
    base = $derived(data.prefix + (sponsoring ? '/patenschaft' : '/katzen'))
  let t = $derived(messages[l]),
    d = $derived(discovery[l]),
    f = $derived(filters[l])
  let labels = $derived(
    l === 'en'
      ? ['Apply filters', 'Cancel', 'Loading…', 'Could not load cats', 'Sort']
      : l === 'el'
        ? ['Εφαρμογή φίλτρων', 'Ακύρωση', 'Φόρτωση…', 'Δεν φορτώθηκαν οι γάτες', 'Ταξινόμηση']
        : [
            'Filter anwenden',
            'Abbrechen',
            'Wird geladen…',
            'Katzen konnten nicht geladen werden',
            'Sortieren',
          ],
  )
  let choices = $derived([
    { name: 'sex', label: f[0], items: { w: f[1], m: f[2] } },
    { name: 'age', label: f[3], items: { young: f[4], adult: f[5], senior: f[6], unknown: f[7] } },
    {
      name: 'color',
      label: l === 'en' ? 'Coat colour' : l === 'el' ? 'Χρώμα τριχώματος' : 'Fellfarbe',
      items: coatLabels[l],
    },
    { name: 'need', label: f[8], items: { care: f[9], colony: t.colony } },
    {
      name: 'location',
      label: f[10],
      items: Object.fromEntries(data.locations.map((x) => [x, placeName(x, l)])),
    },
  ])
  let active = $derived(
    choices
      .filter((c) => v[c.name])
      .map((c) => ({
        ...c,
        value: Object.hasOwn(c.items, v[c.name]) ? Reflect.get(c.items, v[c.name]) : v[c.name],
      })),
  )
  let start = 0,
    pinned = $state(false)
  function track(edge: HTMLElement) {
    const observer = new IntersectionObserver(([entry]) => {
      pinned = entry.boundingClientRect.top < 0
    })
    observer.observe(edge)
    return () => observer.disconnect()
  }
  const copy = $derived(album[l])
  const title = $derived(t.cats.split(' '))
  type Row = (typeof data.cats)[number]
  const key = $derived(base + searchSuffix(v))
  const initial = $derived(Number(v.page || 1))
  let extra = $state.raw<Row[]>([])
  let depth = $state(1)
  let changed = $state(false)
  let after = $derived(data.continuation)
  let loading = $state(false)
  let failed = $state(false)
  let exhausted = $state(false)
  let request: AbortController | undefined
  let retryDepth: number | undefined
  let restoreY: number | undefined
  let returnTo: string | undefined
  const loaded = $derived(Math.max(initial, depth))
  const cards = $derived.by(() => {
    const current = new Map(data.index.map((cat) => [cat.id, cat]))
    const seen = new Set(data.cats.map((cat) => cat.id))
    return [
      ...data.cats,
      ...extra.flatMap((cat) => {
        const row = current.get(cat.id)
        return !row || seen.has(cat.id) ? [] : [{ ...cat, saved: row.saved }]
      }),
    ]
  })
  // Keep only the depth and scroll offset in history. Read fresh public profiles
  // and member favourites when the visitor returns from a cat's story.
  export const snapshot = {
    capture: () => ({ key, depth: loaded, y: window.scrollY }),
    restore: (value: { key: string; depth: number; y: number }) => {
      if (value?.key === key && value.depth > initial) {
        restoreY = value.y
        void loadMore(value.depth)
      }
    },
  }
  function resetList() {
    request?.abort()
    request = undefined
    changed = false
    after = data.continuation
    extra = []
    retryDepth = undefined
    depth = 1
    loading = false
    failed = false
    exhausted = false
    restoreY = undefined
  }
  onDestroy(() => request?.abort())
  async function loadMore(end = loaded + 1) {
    if (loading || exhausted || cards.length >= data.total) return
    const controller = new AbortController()
    request = controller
    const currentKey = key
    retryDepth = end
    const from = loaded
    loading = true
    try {
      const res = await fetch(
        data.prefix +
          '/katzen/batch' +
          searchSuffix({ ...v, page: String(end) }) +
          '&start=' +
          from +
          '&after=' +
          after,
        { signal: controller.signal },
      )
      if (controller.signal.aborted) return
      if (res.status === 409) {
        changed = true
        return
      }
      if (!res.ok) throw Error('Batch unavailable')
      const result: { cats: Row[]; total: number; continuation: string | null } = await res.json()
      if (controller.signal.aborted || key !== currentKey) return
      after = result.continuation
      const seen = new Set(cards.map((cat) => cat.id))
      extra = [...extra, ...result.cats.filter((cat) => !seen.has(cat.id))]
      failed = false
      depth = end
      exhausted = end * data.size >= result.total
      if (restoreY !== undefined) {
        await tick()
        if (controller.signal.aborted) return
        window.scrollTo(0, restoreY)
        restoreY = undefined
        if (returnTo) document.getElementById('cat-' + returnTo)?.focus({ preventScroll: true })
      }
    } catch {
      if (!controller.signal.aborted) failed = true
    } finally {
      if (request === controller) loading = false
    }
  }
  function observeEnd(node: HTMLElement) {
    if (!('IntersectionObserver' in window)) {
      failed = true
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !failed && !navigating.to) void loadMore()
      },
      // A jump to the bottom can put the marker above a short viewport.
      { rootMargin: '1000px 0px 240px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }
  const filtered = $derived(Boolean(active.length || v.q))
  function matches(values: Record<string, string>) {
    return data.index.filter(
      (c) =>
        (!values.sex || values.sex === c.sex) &&
        (!values.age || values.age === c.age) &&
        (!values.color || values.color === c.color) &&
        (!values.need || c.need.includes(values.need)) &&
        (!values.location || values.location.toLowerCase() === c.location.toLowerCase()),
    )
  }
  const quick = $derived(
    [
      ['need', 'care'],
      ['age', 'young'],
      ['age', 'senior'],
      ['location', 'Chania'],
      ['location', 'Peristeri'],
    ]
      .map(([key, value], i) => ({ key, value, label: copy.quick[i] }))
      .filter((x) => v[x.key] !== x.value && matches({ ...v, [x.key]: x.value }).length),
  )
  const pool = $derived(
    matches(v)
      .map((cat, i) => ({ ...cat, page: String(Math.floor(i / data.size) + 1) }))
      .filter((c) => c.available),
  )
  let pick = $state<(typeof pool)[number]>()
  let card: HTMLDialogElement
  async function surprise() {
    const others = pool.filter((c) => c.id !== pick?.id)
    const options = others.length ? others : pool
    pick = options[Math.floor(Math.random() * options.length)]
    await tick()
    if (card.isConnected && !card.open) card.showModal()
  }
  let message = $state('')
  let timer: ReturnType<typeof setTimeout>
  function saved(name: string) {
    message = copy.saved(name)
    clearTimeout(timer)
    timer = setTimeout(() => (message = ''), 2700)
  }
  onDestroy(() => clearTimeout(timer))
  function href(values: Record<string, string>) {
    return base + searchSuffix({ ...v, page: '', ...values })
  }
  let open = $state(false),
    draft = $state<Record<string, string>>({})
  let trigger = $state<HTMLButtonElement>(null!),
    panel = $state<HTMLDialogElement>(null!),
    form = $state<HTMLFormElement>(null!)
  function close(focus = false) {
    if (open) panel?.close()
    open = false
    draft = { sex: '', age: '', need: '', location: '', color: '', ...v }
    if (focus) {
      trigger.focus({ preventScroll: true })
      const position = start
      void tick().then(() => window.scrollTo(0, position))
    }
  }
  function outside(target: EventTarget | null) {
    if (open && target instanceof Node && !panel.contains(target) && !trigger.contains(target))
      close()
  }
  function submit(apply = false, typing = false) {
    const fields = new FormData(form)
    const values = {
      ...(apply ? draft : v),
      q: String(fields.get('q') || ''),
      order: String(fields.get('order') || ''),
      page: '',
    }
    close()
    void goto(base + searchSuffix(values), { keepFocus: typing })
  }
  afterNavigate(({ type, from, to }) => {
    if (from?.url.search !== to?.url.search || from?.url.pathname !== to?.url.pathname) resetList()
    returnTo = type === 'popstate' ? (from?.params?.animalId ?? from?.params?.id) : undefined
    close()
    card?.close()
    if (returnTo) document.getElementById('cat-' + returnTo)?.focus({ preventScroll: true })
  })
  onNavigate(resultsNavigation)
</script>

<SearchHead
  heading={sponsoring ? flow.welcome : t.cats}
  body={searchLabels(l).cats}
  type="CollectionPage"
  items={data.cats.map((c) => '/katzen/' + c.id)}
/>

<svelte:window
  onpointerdown={(e) => outside(e.target)}
  onfocusin={(e) => outside(e.target)}
  onkeydown={(e) => {
    if (open && e.key === 'Escape') {
      e.preventDefault()
      close(true)
    }
  }}
/>
<div class="album" {@attach pressFeedback}>
  {#if sponsoring}
    <SponsorSteps locale={l} step={1} />
    <div class="welcome">
      <h1 id="catalogue" tabindex="-1">{flow.welcome}</h1>
      <p><em>{flow.joy}</em></p>
      <strong>{flow.first}</strong>
    </div>
  {:else}
    <div class="opening">
      <h1 id="catalogue" tabindex="-1">
        {title.slice(0, -1).join(' ')} <em>{title.at(-1)}</em><Icon name="heart" size={22} />
      </h1>
      <p>{copy.intro}</p>
    </div>
  {/if}
  <div class="tools">
    <div class="edge" {@attach track}></div>
    {#key JSON.stringify({ ...v, q: undefined })}
      <form
        bind:this={form}
        method="get"
        class={{ filters: true, pinned, open }}
        onsubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <div class="search">
          <Icon name="search" size={19} /><input
            name="q"
            type="search"
            maxlength="160"
            placeholder={copy.search}
            aria-label={t.search}
            value={v.q ?? ''}
            {@attach liveSearch(() => submit(false, true))}
          />
        </div>
        <button
          type="button"
          bind:this={trigger}
          class={{ active: active.length > 0 }}
          aria-controls="facets"
          aria-expanded={open}
          onclick={() => {
            if (open) close()
            else {
              draft = { sex: '', age: '', need: '', location: '', color: '', ...v }
              start = scrollY
              open = true
              if (matchMedia('(max-width:760px)').matches) panel.showModal()
              else panel.show()
            }
          }}><Icon name="settings" size={18} /><span>{d.filter}</span></button
        >
        <dialog
          id="facets"
          aria-label={d.filter}
          bind:this={panel}
          oncancel={(event) => {
            event.preventDefault()
            close(true)
          }}
          closedby="any"
          onclose={() => {
            if (open && !panel.open) close(true)
          }}
        >
          <div class="sheet-title">
            <strong>{d.filter}</strong><button
              type="button"
              aria-label={copy.close}
              onclick={() => close(true)}>×</button
            >
          </div>
          {#each choices as c (c.name)}
            <label
              >{c.label}<select name={c.name} bind:value={draft[c.name]}>
                <option value="">{l === 'el' ? 'Όλα' : l === 'en' ? 'All' : 'Alle'}</option>
                {#each Object.entries(c.items) as [key, label] (key)}<option value={key}
                    >{label}</option
                  >{/each}
              </select></label
            >
          {/each}
          <button type="button" class="apply" onclick={() => submit(true)}
            >{copy.apply(matches(draft).length)}</button
          >
          <button type="button" class="cancel" onclick={() => close(true)}>{labels[1]}</button>
        </dialog>
        <select
          class={{ active: !!v.order }}
          name="order"
          aria-label={f[11]}
          defaultValue={v.order ?? ''}
          onchange={() => submit()}
        >
          <option value="">{labels[4]}</option>
          {#each Object.entries( { az: 'A–Z', za: 'Z–A', young: f[12], old: f[13] } ) as [key, label] (key)}<option
              value={key}>{label}</option
            >{/each}
        </select>
      </form>
    {/key}
  </div>
  <div class="quick">
    {#if pool.length}<button type="button" class="surprise" onclick={surprise}
        ><Icon name="shuffle" size={18} />{copy.surprise}</button
      >{/if}
    {#each quick as item (item.value)}
      <a href={href({ [item.key]: item.value })}
        >{#if item.key === 'need'}<Icon name="heart" size={15} />{/if}{item.label}</a
      >
    {/each}
  </div>
  <div class="chips">
    {#each active as c (c.name)}
      <a
        out:collapse
        href={href({ [c.name]: '' })}
        aria-label={t.remove + ' ' + c.label + ' ' + c.value}>{c.value} ×</a
      >
    {/each}
  </div>
  <div role="status" class="count">
    {#if navigating.to}{labels[2]}{:else if data.failed}{labels[3]}<button
        type="button"
        onclick={() => location.reload()}>{install[l].retry}</button
      >
    {:else}
      {copy.count(data.total, filtered)}
      {#if filtered || v.order}<a href={base}>{f[14]}</a>{/if}
    {/if}
  </div>
  {#if !data.failed}
    {#key key}
      <div class="grid" {@attach reveal('.albumCard,.invite', true)}>
        {#each cards as cat, i (cat.id)}
          <Card
            {sponsoring}
            catalogue
            depth={loaded}
            {cat}
            locale={l}
            onSaved={() => saved(cat.name ?? t.colony)}
          />
          {#if !sponsoring && i === 11 && !filtered && pool.length}
            <aside class="invite">
              <img
                loading="lazy"
                src="/photos/dora-aizac.webp"
                alt={journal[l].dora}
                width="190"
                height="160"
              />
              <div>
                <h2>{copy.title} <em>{copy.accent}</em></h2>
                <p>{priceText(copy.support, page.data.currency)}</p>
                <a href={data.prefix + '/helfen'}>{copy.how} →</a>
              </div>
            </aside>
          {/if}
        {:else}
          <div class="empty">
            <svg
              viewBox="0 0 124 76"
              width="124"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              stroke-width="2.2"
              stroke-linecap="round"
            >
              <circle cx="49" cy="36" r="29" fill="var(--kh-palette-petal)" />
              <path
                d="M22 28Q52 32 65 60M30 14Q67 26 75 48M25 21Q59 28 71 55M21 36Q48 42 57 64M29 57Q31 49 37 44M40 64Q41 55 46 51M55 8L43 19M66 14L54 25M73 21L63 32M50 65C77 74 105 53 89 47S72 71 114 64"
              />
            </svg>
            <h2>{copy.empty}</h2>
            <p>{copy.hint}</p>
            <a class="action" href={base}>{copy.reset}</a>
          </div>
        {/each}
      </div>
    {/key}
    {#if data.saved >= 2}<div class="returning">
        {copy.returning} <a href={data.prefix + '/mein-bereich/favoriten'}>{t.saved} →</a>
      </div>{/if}
    {#if data.total > data.size}
      <div class="more" role="status">
        {#if changed}<RefreshResults
            href={href({ page: String(loaded + 1) })}
            selector=".grid [id^=cat-]"
          />
        {:else if failed}
          <!-- Keep the retry row in place until the new cards extend the grid. -->
          <span>{labels[3]}</span><button
            type="button"
            disabled={loading}
            onclick={() => loadMore(retryDepth)}>{loading ? labels[2] : install[l].retry}</button
          >
        {:else if loading}
          <span>{labels[2]}</span>
        {:else if !exhausted && cards.length < data.total}
          <div class="edge" {@attach observeEnd}></div>
          <noscript><a href={href({ page: String(loaded + 1) })}>{copy.next}</a></noscript>
        {/if}
        {copy.range(1, cards.length, data.total)}
        <progress value={cards.length} max={data.total} aria-label={t.cats}></progress>
      </div>
    {/if}
  {/if}
  <div role="status" class="notice">
    {#if message}<span><Icon name="heart" filled size={17} />{message}</span>{/if}
  </div>
  <dialog class="pick" bind:this={card} closedby="any" aria-label={copy.surprise}>
    <button class="dismiss" aria-label={copy.close} onclick={() => card.close()}>×</button>
    {#if pick}
      {#key pick.id}
        <a
          data-sponsor-source={sponsoring ? pick.id : undefined}
          href={base +
            '/' +
            pick.id +
            (sponsoring ? '?auswahl=1' : searchSuffix({ ...v, page: pick.page }))}
        >
          {#if pick.photo}<img
              src={mediaURL(pick.photo, false, 480)}
              alt={pick.name ?? t.colony}
            />{:else}<Icon name="paw" size={56} />{/if}
          <em>{pick.name ?? t.colony}</em>{sponsoring ? flow.select : copy.meet} →</a
        >
      {/key}
      {#if pool.length > 1}<button class="surprise" onclick={surprise}
          ><Icon name="shuffle" size={18} />{copy.surprise}</button
        >{/if}
    {/if}
  </dialog>
</div>

<style>
  .welcome {
    text-align: center;
    margin: 0 auto 1.4rem;
    max-width: 760px;
    text-wrap: balance;
  }
  .welcome p {
    font: 600 var(--kh-size-caption)/1.22 var(--kh-family-hand);
    margin: 0.35em 0 0.65em;
    color: var(--kh-text-accent);
  }
  .welcome h1 {
    font-size: var(--kh-size-account);
  }

  .count,
  .chips {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
  }
  /* Prevent the footer becoming the scroll anchor as cards are inserted above it. */
  :global(html:has(.album)) {
    overflow-anchor: none;
  }
  .tools {
    display: contents;
  }
  .edge {
    height: 1px;
    margin-bottom: -1px;
  }
  .count,
  .chips {
    clear: both;
  }
  h1 {
    font-size: var(--kh-size-section);
    margin: 0;
    scroll-margin-top: 24px;
  }
  .filters {
    grid-template-columns: minmax(0, 1.3fr) auto minmax(150px, 0.45fr);
    width: 100%;
    position: sticky;
    top: var(--site-inset);
    z-index: var(--kh-layer-sticky);
    padding-block: 8px;
    transition: top var(--bar-duration) ease-out;
  }
  .filters.open {
    transition: none;
    overflow-anchor: none;
  }
  .filters::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    background: var(--kh-palette-paper);
  }
  .filters.pinned::before {
    box-shadow: 0 0 0 100vmax var(--kh-palette-paper);
    clip-path: inset(0 -100vmax);
  }
  .filters.pinned::after {
    content: '';
    position: absolute;
    bottom: 0;
    right: 0;
    height: 1px;
    width: min(90vw, 1250px);
    background: var(--kh-border-divider);
  }
  .grid :global(:focus),
  .grid :global(:target) {
    scroll-margin-top: 88px;
  }
  @media (max-width: 980px) {
    .filters {
      width: 100%;
    }
    .filters.pinned::after {
      width: 100%;
    }
  }
  .filters > button,
  .search input,
  .filters > select,
  .chips a {
    border-radius: var(--kh-radius-pill);
    background-color: var(--kh-surface-raised);
    color: inherit;
    min-height: 46px;
    padding: 8px 16px;
    border: 1px solid var(--kh-border-panel);
  }
  .filters > select {
    padding-right: 36px;
  }
  .filters > button[aria-expanded='true'],
  .chips a,
  .cancel {
    background: var(--kh-surface-private);
    color: var(--kh-text-primary);
  }
  #facets[open] {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  #facets > :is(.sheet-title, button, label:nth-of-type(n + 3)) {
    grid-column: 1/-1;
  }
  #facets select {
    min-width: 0;
    width: 100%;
  }
  #facets {
    position: absolute;
    top: calc(100% + 8px);
    inset-inline: auto 0;
    margin: 0;
    border: 0;
    color: inherit;
    z-index: 5;
    width: min(400px, 100%);
    background: var(--kh-surface-raised);
    box-shadow: var(--kh-shadow-floating);
    padding: 20px;
    border-radius: 20px;
    max-height: max(120px, calc(100dvh - var(--site-inset) - 180px));
    overflow: auto;
  }
  #facets[open] {
    display: grid;
    gap: 12px;
  }
  .chips a {
    white-space: nowrap;
  }
  .chips:not(:empty) {
    margin-top: 14px;
  }
  .count {
    min-height: 44px;
    font-weight: 700;
    font-size: var(--kh-size-label);
  }
  .count a {
    color: var(--kh-text-accent);
    text-decoration: underline;
  }
  .grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 30px 22px;
  }
  @media (max-width: 1020px) {
    .grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }
  @media (max-width: 599px) {
    .grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 17px 12px;
    }
    .grid :global(:focus),
    .grid :global(:target) {
      scroll-margin-top: 140px;
    }
    .filters {
      grid-template-columns: minmax(0, 1fr) 46px 46px;
      gap: 7px;
    }
    .filters > button,
    .filters > select {
      width: 46px;
      padding: 0;
      justify-content: center;
      position: relative;
    }
    .filters > button span {
      position: absolute;
      overflow: hidden;
      clip-path: inset(50%);
      width: 1px;
      height: 1px;
    }
    .filters > select {
      color: transparent;
      background-position: center;
      background-size: 22px;
    }
    .filters > select option {
      color: var(--kh-text-primary);
    }
  }
  @media (max-width: 760px) {
    #facets[open] {
      position: fixed;
      inset: auto 0 0;
      width: 100%;
      max-width: none;
      max-height: 90dvh;
      padding: 14px 20px calc(22px + env(safe-area-inset-bottom));
      border-radius: 26px 26px 0 0;
      overscroll-behavior: contain;
    }
    :global(html:has(#facets:modal)) {
      overflow: hidden;
    }
  }
  @media (max-height: 480px) and (min-width: 600px) {
    #facets[open] {
      grid-template-columns: 1fr 1fr;
      gap: 6px;
      padding: 10px;
    }
  }
  @media (max-height: 480px) and (max-width: 1150px) {
    .grid {
      margin-top: 6px;
      gap: 16px 12px;
    }
    .count {
      min-height: 32px;
    }
    .filters {
      padding-block: 4px;
    }
    :global(main:has(.filters)) {
      padding-top: 8px;
    }
  }
  .opening {
    display: grid;
    grid-template-columns: auto 1fr;
    align-items: center;
    gap: 4%;
    margin: 12px 0 24px;
  }
  .opening h1 {
    font-size: var(--kh-size-page);
    line-height: 1.12;
    letter-spacing: -0.04em;
  }
  .opening h1 :global(svg) {
    margin-left: 10px;
    vertical-align: top;
    rotate: 14deg;
    color: var(--kh-text-accent);
  }
  .opening p {
    max-width: 56ch;
    margin: 0;
    text-wrap: pretty;
    line-height: 1.55;
  }
  .album em {
    font: 600 var(--kh-size-accent)/1 var(--kh-family-hand);
    color: var(--kh-text-accent);
    letter-spacing: normal;
  }
  .search {
    position: relative;
    display: grid;
    align-items: center;
  }
  .search :global(svg) {
    position: absolute;
    left: 16px;
    pointer-events: none;
    color: #577066;
  }
  .search input {
    padding-left: 45px;
    background-color: #f6f1e9;
  }
  .filters > button,
  .quick a,
  .surprise,
  .notice span {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }
  .filters > button,
  .filters > select {
    background-color: var(--kh-surface-photo);
  }
  .filters > button:hover,
  .filters > select:hover,
  .search input:hover {
    border-color: var(--kh-text-accent);
  }
  .filters > button[aria-expanded='true'],
  .filters > button.active,
  .filters > select.active {
    background-color: var(--kh-palette-petal);
  }
  .sheet-title {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font: 400 var(--kh-size-entry)/1 var(--kh-family-display);
    grid-column: 1/-1;
  }
  .sheet-title button,
  .dismiss {
    width: 44px;
    min-height: 44px;
    padding: 0;
    color: inherit;
    background: var(--kh-palette-petal);
    font-size: var(--kh-size-entry);
  }
  dialog::backdrop {
    background: #19332950;
  }
  .quick {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    margin: 5px 0 12px;
  }
  .quick a,
  .surprise,
  .chips a {
    font-size: var(--kh-size-label);
    line-height: 1.2;
    min-height: 44px;
    border-radius: 28px;
    padding: 10px 16px;
    font-weight: 700;
    white-space: nowrap;
    display: inline-flex;
    align-items: center;
  }
  .quick > * {
    flex: none;
  }
  .quick a {
    color: inherit;
    background: var(--kh-surface-private);
  }
  .quick a:nth-last-child(-n + 2) {
    background: #f6edde;
  }
  .surprise {
    background: var(--kh-palette-petal);
    color: var(--kh-text-accent);
    width: auto;
  }
  .quick a:hover,
  .surprise:hover,
  .chips a:hover,
  .dismiss:hover,
  .sheet-title button:hover,
  .cancel:hover {
    background: #efd7ce;
    color: #773244;
  }
  .count {
    font-size: var(--kh-size-label);
    color: #506558;
    gap: 14px;
  }
  .count::after {
    content: '';
    flex: 1;
    border-top: 1px dashed var(--kh-border-panel);
  }
  .grid {
    margin-top: 12px;
    row-gap: 32px;
  }
  .invite,
  .empty {
    grid-column: 1/-1;
  }
  .invite {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6%;
    padding: 32px 5%;
    border-radius: 26px;
    background: var(--kh-surface-private);
    margin: 8px 0;
  }
  .invite img {
    object-fit: cover;
    rotate: -3deg;
    border: 7px solid white;
    box-shadow: var(--kh-shadow-print);
    width: clamp(160px, 19%, 220px);
    height: auto;
    aspect-ratio: 1.15;
  }
  .invite div {
    max-width: 58ch;
  }
  .invite h2,
  .empty h2 {
    margin: 0;
    font: 400 var(--kh-size-section)/1.16 var(--kh-family-display);
    letter-spacing: -0.04em;
  }
  .invite p,
  .empty p {
    margin: 12px 0;
  }
  .invite a,
  .returning a {
    color: var(--kh-text-accent);
    font-weight: 750;
    display: inline-flex;
    align-items: center;
    min-height: 44px;
  }
  .invite a:hover,
  .returning a:hover {
    text-decoration: underline;
  }
  .empty,
  .returning,
  .more {
    margin: 32px auto;
    text-align: center;
    max-width: 60ch;
  }
  .empty svg {
    color: var(--kh-text-accent);
    margin-bottom: 16px;
  }
  .empty .action,
  .more button {
    width: fit-content;
    padding: 14px 24px;
    display: inline-flex;
  }
  .more .edge {
    width: 100%;
  }
  .more {
    display: grid;
    justify-items: center;
    gap: 14px;
    margin-top: 48px;
  }
  progress {
    accent-color: var(--kh-palette-rose);
    width: min(270px, 90%);
    height: 7px;
  }
  .notice {
    position: fixed;
    bottom: calc(96px + env(safe-area-inset-bottom));
    inset-inline: 0;
    text-align: center;
    pointer-events: none;
    z-index: var(--kh-layer-sticky);
  }
  .notice span {
    background: var(--kh-text-primary);
    color: white;
    border-radius: 24px;
    padding: 12px 22px;
    max-width: 92vw;
  }
  .pick {
    width: min(360px, 92vw);
    text-align: center;
    border: none;
    color: inherit;
    background: var(--kh-palette-paper);
    border-radius: 24px;
    padding: 24px;
  }
  .dismiss {
    position: absolute;
    right: 10px;
    top: 10px;
    z-index: 1;
  }
  .pick a {
    display: grid;
    justify-items: center;
    gap: 12px;
    color: var(--kh-text-accent);
    font-weight: 700;
    margin-bottom: 18px;
  }
  .pick img {
    width: 100%;
    aspect-ratio: 1;
    object-fit: cover;
    box-shadow: var(--kh-shadow-print);
    border: 8px solid white;
    rotate: -2deg;
  }
  .pick em {
    font-size: var(--kh-size-section);
  }
  @media (max-width: 980px) {
    .opening {
      display: block;
      margin: 4px 0 12px;
    }
    .opening p {
      margin-top: 8px;
      font-size: var(--kh-size-label);
    }
    .quick {
      flex-wrap: nowrap;
      overflow-x: auto;
      scrollbar-width: thin;
      padding: 4px;
      margin: 0 -4px;
    }
    .quick a,
    .surprise {
      font-size: var(--kh-size-small);
      padding: 8px 13px;
    }
  }
  @media (max-width: 599px) {
    .quick:not(:empty) {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 6px;
      overflow: visible;
    }
    .quick > :is(a, button) {
      white-space: normal;
      text-align: center;
      justify-content: center;
      padding: 6px;
      overflow-wrap: anywhere;
    }
    .quick > :only-child {
      justify-self: start;
      padding-inline: 16px;
      grid-column: 1/-1;
    }
    .grid {
      row-gap: 22px;
      margin-top: 6px;
    }
    .invite {
      flex-direction: column;
      gap: 22px;
      padding: 24px;
    }
    .invite img {
      width: 58%;
    }
    .search input {
      padding-left: 35px;
      padding-right: 6px;
    }
    .search :global(svg) {
      left: 10px;
    }
    .filters > select {
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23203e34' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.8'%3E%3Cpath d='M7 20V4m-4 4 4-4 4 4m6-4v16m-4-4 4 4 4-4'/%3E%3C/svg%3E");
      background-repeat: no-repeat;
    }
    .filters > button.active::after {
      content: '';
      position: absolute;
      right: 3px;
      top: 2px;
      background: var(--kh-palette-rose);
      width: 8px;
      height: 8px;
      border-radius: 50%;
    }
    .filters.pinned {
      padding-block: 3px;
    }
    .count {
      font-size: var(--kh-size-small);
      gap: 8px;
    }
  }
  @media (max-height: 480px) and (max-width: 1150px) {
    .opening {
      margin: 0;
    }
    .opening h1 {
      font-size: var(--kh-size-card);
    }
    .opening p {
      display: none;
    }
    .quick {
      float: right;
      width: 60%;
      margin: 0;
      padding: 0;
    }
    .count {
      clear: none;
      min-height: 36px;
    }
    .grid {
      clear: both;
    }
    .chips:empty {
      display: none;
    }
    .quick a,
    .quick button {
      min-height: 36px;
      padding: 4px 12px;
    }
    .grid {
      margin-top: 2px;
    }
  }
</style>
