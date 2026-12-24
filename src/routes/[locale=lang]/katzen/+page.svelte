<script lang="ts">
  import { liveSearch } from '$lib/navigation/liveSearch'
  import SearchHead from '$lib/SearchHead.svelte'
  import { labels as searchLabels } from '$lib/search'
  import { tick } from 'svelte'
  import Card from '$lib/components/public/Card.svelte'
  import { discovery } from '$lib/discovery'
  import { filters, messages } from '$lib/i18n'
  import { searchSuffix } from '$lib/navigation/browse'
  import ListPages from '$lib/components/common/ListPages.svelte'
  import { goto, afterNavigate } from '$app/navigation'
  import { navigating } from '$app/state'
  import { install } from '$lib/navigation/install'
  let { data } = $props()
  let v = $derived(data.filters),
    l = $derived(data.locale),
    base = $derived(data.prefix + '/katzen')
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
    { name: 'need', label: f[8], items: { care: f[9], colony: t.colony } },
    {
      name: 'location',
      label: f[10],
      items: Object.fromEntries(data.locations.map((x) => [x, x])),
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
  function followPanel() {
    if (open && matchMedia('(max-width:760px)').matches)
      form.style.setProperty('--shift', Math.max(0, scrollY - start) + 'px')
  }
  let open = $state(false),
    draft = $state<Record<string, string>>({})
  let trigger = $state<HTMLButtonElement>(null!),
    panel = $state<HTMLElement>(null!),
    form = $state<HTMLFormElement>(null!)
  function close(focus = false) {
    if (open) form?.style.removeProperty('--shift')
    open = false
    draft = { sex: '', age: '', need: '', location: '', ...v }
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
    void goto(base + searchSuffix(values), { keepFocus: typing, noScroll: typing })
  }
  afterNavigate(({ type, from }) => {
    close()
    if (type === 'popstate' && from?.params?.id)
      document.getElementById('cat-' + from.params.id)?.focus({ preventScroll: true })
  })
</script>

<SearchHead
  heading={t.cats}
  body={searchLabels(l).cats}
  type="CollectionPage"
  items={data.cats.map((c) => '/katzen/' + c.id)}
/>

<svelte:window
  onscroll={followPanel}
  onpointerdown={(e) => outside(e.target)}
  onfocusin={(e) => outside(e.target)}
  onkeydown={(e) => {
    if (open && e.key === 'Escape') {
      e.preventDefault()
      close(true)
    }
  }}
/>
<div class="tools">
  <h1 id="catalogue" tabindex="-1">{t.cats}</h1>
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
      <input
        name="q"
        type="search"
        maxlength="160"
        placeholder={d.search}
        aria-label={t.search}
        value={v.q ?? ''}
        {@attach liveSearch(() => submit(false, true))}
      />
      <button
        type="button"
        bind:this={trigger}
        aria-controls="facets"
        aria-expanded={open}
        onclick={() => {
          if (open) close()
          else {
            draft = { sex: '', age: '', need: '', location: '', ...v }
            start = scrollY
            open = true
          }
        }}>{d.filter}{active.length ? ' (' + active.length + ')' : ''}</button
      >
      <div hidden={!open} id="facets" bind:this={panel}>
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
        <button type="button" class="apply" onclick={() => submit(true)}>{labels[0]}</button>
        <button type="button" class="cancel" onclick={() => close(true)}>{labels[1]}</button>
      </div>
      <select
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
{#if active.length}<div class="chips">
    {#each active as c (c.name)}
      <a
        href={base + searchSuffix({ ...v, [c.name]: '', page: '' })}
        aria-label={t.remove + ' ' + c.label + ' ' + c.value}>{c.value} ×</a
      >
    {/each}
  </div>{/if}
<div role="status" class="count">
  {#if navigating.to}{labels[2]}{:else if data.failed}{labels[3]}
    <button type="button" onclick={() => location.reload()}>{install[l].retry}</button>{:else}
    {t.cats} · {data.total}
    {#if active.length || v.q || v.order}<a href={base}>{f[14]}</a>{/if}
  {/if}
</div>
{#if !data.failed}
  <div class="grid">
    {#each data.cats as cat (cat.id)}<Card catalogue {cat} locale={l} />{:else}<p>
        {t.empty}
      </p>{/each}
  </div>
  <ListPages locale={l} total={data.total} size={data.size} values={v} {base} />
{/if}

<style>
  .count,
  .chips {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
  }
  :global(main:has(.filters)) {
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
  @media (min-width: 981px) {
    h1 {
      float: left;
      max-width: calc(100% - 575px);
      padding-top: 8px;
    }
    .filters {
      margin-left: auto;
    }
  }
  h1 {
    font-size: var(--kh-size-section);
    margin: 0;
    scroll-margin-top: 24px;
  }
  .filters {
    grid-template-columns: minmax(0, 1.3fr) auto minmax(0, 1fr);
    width: min(100%, 560px);
    position: sticky;
    top: calc(var(--site-inset) - var(--shift, 0px));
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
  .filters > input,
  .filters > select,
  .chips a {
    border-radius: var(--kh-radius-pill);
    background-color: var(--kh-surface-raised);
    color: inherit;
    min-height: 46px;
    padding: 8px 16px;
    border: 1px solid var(--kh-border-control);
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
  #facets {
    position: absolute;
    top: calc(100% + 8px);
    right: 0;
    z-index: 5;
    width: min(400px, 100%);
    background: var(--kh-surface-raised);
    box-shadow: var(--kh-shadow-floating);
    padding: 20px;
    border-radius: 20px;
    max-height: max(120px, calc(100dvh - var(--site-inset) - 180px));
    overflow: auto;
  }
  #facets:not([hidden]) {
    display: grid;
    gap: 12px;
  }
  .chips {
    margin-top: 14px;
  }
  .count {
    min-height: 44px;
    font-weight: 700;
    font-size: 15px;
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
      grid-template-columns: auto minmax(0, 1fr);
      width: 100%;
    }
    .filters > input,
    #facets {
      grid-column: 1/-1;
    }
    #facets {
      position: static;
      width: 100%;
      order: 4;
      max-height: none;
      overflow: visible;
    }
  }
  @media (min-width: 600px) and (max-width: 760px) {
    #facets {
      position: static;
      grid-column: 1/-1;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      order: 4;
      max-height: none;
      overflow: visible;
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
</style>
