<script lang="ts">
  import { placeName } from '$lib/places'
  import RefreshResults from '$lib/components/public/RefreshResults.svelte'
  import { storyNavigation } from '$lib/motion/scroll'

  import { onDestroy, tick } from 'svelte'
  import { navigating } from '$app/state'
  import { afterNavigate, beforeNavigate, onNavigate } from '$app/navigation'
  import SearchHead from '$lib/SearchHead.svelte'
  import PageIntro from '$lib/components/common/PageIntro.svelte'
  import Icon from '$lib/Icon.svelte'
  import { association } from '$lib/association'
  import { messages } from '$lib/i18n'
  import { journal } from '$lib/homeJournal'
  import { homeCopy } from '$lib/homeCopy'
  import { archiveText } from '$lib/editorial/story'
  import { diaryCopy } from '$lib/editorial/diary'
  import { reveal } from '$lib/motion/reveal'
  import { pressFeedback } from '$lib/motion/press'
  import '$lib/motion/diary.css'
  import type { PageData } from './$types'

  let { data }: { data: PageData } = $props()
  const l = $derived(data.locale)
  const t = $derived(diaryCopy[l])
  const base = $derived(data.prefix + '/aktuelles')
  const fields = $derived(data.pages.aktuelles?.fields ?? association[l].aktuelles)
  const intro = $derived(
    fields[1] ===
      'Geschichten von Piroska auf Kreta, Dora in Peristeri und Despina in Elefsina. Archivberichte schildern die Situation zum Zeitpunkt des ursprünglichen Beitrags.' ||
      fields[1] === association[l].aktuelles[1]
      ? t.intro
      : fields[1],
  )
  const topics = ['', 'crete', 'athens', 'memory', 'archive']
  const dates = $derived(
    new Intl.DateTimeFormat(l, { dateStyle: 'long', timeZone: 'Europe/Zurich' }),
  )
  function suffix(filter = data.filter, depth = 1) {
    const params = new URLSearchParams()
    if (data.q) params.set('q', data.q)
    if (filter) params.set('filter', filter)
    if (depth > 1) params.set('page', String(depth))
    return params.size ? '?' + params : ''
  }
  const key = $derived(base + suffix(data.filter, data.page))
  type Item = PageData['stories'][number]
  let rows = $derived(data.stories)
  let depth = $derived(data.page)
  let total = $derived(data.total)
  const feature = $derived(rows.find((item) => item.featured))
  const cards = $derived(rows.filter((item) => !item.featured))
  const recent = $derived(cards.filter((item) => !item.archive).length)
  // Place the invitation between complete rows of archive photographs.
  const inviteAt = $derived(recent >= 6 ? 6 : recent > 0 && recent < 3 ? recent + 6 : recent || 6)
  let request: AbortController | undefined
  let changed = $state(false)
  let after = $derived(data.continuation)
  let loading = $state(false)
  let failed = $state(false)
  let resume: { depth: number; y: number } | undefined
  export const snapshot = {
    capture: () => ({ key, depth, y: window.scrollY }),
    restore: (saved: { key: string; depth: number; y: number }) => {
      if (saved?.key === key && saved.depth > depth) {
        resume = saved
        void append()
      }
    },
  }
  function cancel() {
    request?.abort()
    request = undefined

    loading = failed = false
    resume = undefined
  }
  afterNavigate(() => {
    changed = false
  })
  beforeNavigate(cancel)
  onDestroy(cancel)
  async function append() {
    if (loading || depth * data.size >= total) return
    const next = resume?.depth ?? depth + 1
    const controller = new AbortController()
    request = controller
    loading = true
    try {
      const res = await fetch(
        base + '/batch' + suffix(data.filter, next) + '&start=' + depth + '&after=' + after,
        {
          signal: controller.signal,
        },
      )
      if (controller.signal.aborted || request !== controller) return
      if (res.status === 409) {
        changed = true
        return
      }
      if (!res.ok) throw Error('Stories unavailable')
      const batch: { stories: Item[]; total: number; continuation: string | null } =
        await res.json()
      if (controller.signal.aborted || request !== controller) return
      after = batch.continuation
      const seen = new Set(rows.map((item) => item.kind + item.id))
      rows = [...rows, ...batch.stories.filter((item) => !seen.has(item.kind + item.id))]
      total = batch.total || rows.length
      depth = next
      failed = false
      if (resume) {
        await tick()
        if (resume && !controller.signal.aborted) window.scrollTo(0, resume.y)
        resume = undefined
      }
    } catch {
      if (!controller.signal.aborted) failed = true
    } finally {
      if (request === controller) loading = false
    }
  }
  function observe(node: HTMLElement) {
    if (!('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !failed && !navigating.to) void append()
      },
      { rootMargin: '1000px 0px 220px' },
    )
    io.observe(node)
    return () => io.disconnect()
  }
  const transition = storyNavigation()
  beforeNavigate(transition.begin)
  onNavigate(transition.commit)
  const pending = $derived(
    navigating.type !== 'popstate' && navigating.to?.url.pathname === navigating.from?.url.pathname
      ? navigating.to?.url
      : undefined,
  )
  const selected = $derived(pending ? (pending.searchParams.get('filter') ?? '') : data.filter)
</script>

<SearchHead
  heading={fields[0]}
  body={intro}
  language={data.pages.aktuelles?.language}
  type="CollectionPage"
  items={data.stories.map((s) => '/' + s.kind + '/' + s.id)}
/>

{#snippet meta(item: Item)}
  <small class="meta"
    >{item.kind === 'erinnerung' ? t.filters[3] + ' · ' : ''}{item.archive
      ? archiveText(l)[0] + (item.original ? ' · ' + dates.format(new Date(item.original)) : '')
      : dates.format(new Date(item.published))}{!item.featured && item.location
      ? ' · ' + placeName(item.location, l)
      : ''}</small
  >
{/snippet}
{#snippet read(label: string)}
  <span class="read">{label}<Icon name="arrow" size={18} /></span>
{/snippet}
<div class="diary" {@attach pressFeedback}>
  <div class="opening">
    <div class="intro">
      <PageIntro
        locale={l}
        fields={[fields[0], intro]}
        language={intro === t.intro ? l : (data.pages.aktuelles?.language ?? l)}
      />
    </div>
    {#if feature}
      <a class="letter" href={base + '/' + feature.id}>
        <figure class="taped">
          <img
            src={'/api/stories/' + feature.image + '?w=1200'}
            alt={feature.alt ?? ''}
            lang={feature.fallback ? 'de' : l}
          />
          <figcaption>
            {placeName(feature.location ?? '', l)}<Icon name="heart" size={20} />
          </figcaption>
        </figure>
        <div class="letter-text">
          {@render meta(feature)}
          <h2>{journal[l].from} <em>{journal[l].place}</em></h2>
          <h3 lang={feature.fallback ? 'de' : l}>{feature.title}</h3>
          <p lang={feature.fallback ? 'de' : l}>{feature.excerpt}</p>
          {#if feature.fallback}<small>{messages[l].fallback}</small>{/if}
          {@render read(t.read)}
        </div>
      </a>
    {/if}
  </div>
  <div id="stories">
    <form role="search" action={base}>
      {#if data.filter}<input type="hidden" name="filter" value={data.filter} />{/if}
      {#key key}<input
          type="search"
          name="q"
          value={data.q}
          maxlength="160"
          placeholder={t.search}
          aria-label={t.search}
        />{/key}
      <button aria-label={t.search}><Icon name="search" /></button>
    </form>
    <div class="topics">
      {#each topics as filter, i (filter)}
        <a aria-current={filter === selected ? 'true' : undefined} href={base + suffix(filter)}
          >{t.filters[i]}</a
        >
      {/each}
    </div>
    <small role="status">{pending ? t.loading : total + ' ' + t.count[total === 1 ? 0 : 1]}</small>
  </div>
  {#key key}
    <div
      aria-busy={!!pending}
      class={['entries', 'grid', { pair: recent === 2 }]}
      {@attach reveal('.story:not(.memory),.support', true)}
    >
      {#each cards as item, i (item.kind + item.id)}
        {#if i === inviteAt && !data.q && !data.filter}
          <aside class="support">
            <img loading="lazy" src="/photos/piroska-tabby.jpg" alt={journal[l].piroska} />
            <div>
              <h2>{t.support}</h2>
              <p>{t.help}</p>
              <div class="actions">
                <a class="action" href={data.prefix + '/katzen'}>{t.sponsor}</a><a
                  href={data.prefix + '/spenden'}
                  >{homeCopy[l].once} <Icon name="arrow" size={18} /></a
                >
              </div>
            </div>
          </aside>
        {/if}
        {#if item.archive && !cards[i - 1]?.archive}
          <div class="section">
            <h2>{t.archive}</h2>
            <p>{t.note}</p>
          </div>
        {:else if i === 0}
          <div class="section"><h2>{data.filter === 'memory' ? t.filters[3] : t.latest}</h2></div>
        {/if}
        <a
          class={['story', { memory: item.kind === 'erinnerung', note: !item.image }]}
          id={'story-' + item.kind + item.id}
          href={data.prefix + '/' + item.kind + '/' + item.id}
        >
          {#if item.image}
            <div class={{ taped: i % 4 === 0 || i % 5 === 2 }}>
              <div class="crop">
                <img
                  loading="lazy"
                  decoding="async"
                  src={'/api/stories/' + item.image + '?w=480'}
                  alt={item.alt ?? ''}
                  lang={item.fallback ? 'de' : l}
                />
              </div>
            </div>
          {:else}
            <span class="mark"
              ><Icon name={item.kind === 'erinnerung' ? 'heart' : 'mail'} size={29} /></span
            >
          {/if}
          <div class="words">
            {@render meta(item)}
            <h3 lang={item.fallback ? 'de' : l}>{item.title}</h3>
            {#if item.excerpt}<p lang={item.fallback ? 'de' : l}>{item.excerpt}</p>{/if}
            {#if item.fallback}<small>{messages[l].fallback}</small>{/if}
            {@render read(t.more)}
          </div>
        </a>
      {/each}
    </div>
  {/key}
  <div class="end" aria-live="polite">
    {#if !total}
      <p>{t.empty}</p>
      {#if data.q || data.filter}<a href={base}>{t.reset}</a>{:else}<a
          href={(data.prefix || '/') + '#arbeit'}>{association[l].nav.arbeit}</a
        >{/if}
    {:else if depth * data.size < total}
      {#if changed}<RefreshResults
          href={base + suffix(data.filter, depth + 1)}
          selector="#stories [id^=story-]"
        />
      {:else if failed}
        <button disabled={loading} onclick={() => append()}>{t.retry}</button>
      {:else}
        {#key key + depth}<a
            {@attach observe}
            href={base + suffix(data.filter, depth + 1)}
            onclick={(event) => {
              event.preventDefault()
              void append()
            }}>{loading ? t.loading : t.next}</a
          >{/key}
      {/if}
    {:else if cards.length}
      <Icon name="heart" size={18} /> {t.end}
    {/if}
  </div>
</div>

<style>
  .diary:global([data-scrolling]) {
    overflow-anchor: none;
  }
  .diary {
    --space: clamp(20px, 3vw, 40px);
    --round: clamp(20px, 2vw, 32px);
    --red: var(--kh-text-accent);
  }
  a:hover {
    text-decoration: none;
  }
  img {
    width: 100%;
    display: block;
    object-fit: cover;
  }
  p {
    margin: 0;
    font-weight: var(--kh-weight-body);
    line-height: 1.55;
  }
  .intro :global(p) {
    max-width: 70ch;
    margin: 0;
  }
  .letter,
  .support {
    border-radius: var(--round);
    display: grid;
    grid-template-columns: minmax(0, 0.87fr) minmax(0, 1.13fr);
    gap: clamp(26px, 5vw, 76px);
    align-items: center;
    background: var(--kh-palette-postcard);
    padding: clamp(30px, 4vw, 60px) clamp(30px, 5vw, 74px);
    margin-top: var(--space);
    width: 100%;
  }
  figure {
    background: white;
    padding: 11px 11px 0;
    margin: 0;
    rotate: -3deg;
    border-radius: 5px;
    box-shadow: var(--kh-shadow-print);
  }
  figure img {
    aspect-ratio: 1.44;
    object-position: center 38%;
  }
  figcaption {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    padding: 10px;
    font: 600 var(--kh-size-entry)/1.1 var(--kh-family-hand);
  }
  figcaption :global(svg) {
    color: var(--red);
    rotate: 10deg;
  }
  .taped {
    position: relative;
  }
  .taped:before {
    content: '';
    position: absolute;
    z-index: 1;
    top: -11px;
    left: 38%;
    width: 24%;
    height: 22px;
    background: #e6cc9dcc;
    rotate: 4deg;
  }
  .letter .taped:before {
    height: 28px;
    top: -14px;
  }
  .letter h2 {
    font-size: var(--kh-size-feature);
    margin: 8px 0 16px;
  }
  .letter em {
    font-size: var(--kh-size-accent);
  }
  em:lang(el) {
    font-family: var(--kh-family-accent-el);
  }
  h3 {
    margin: 6px 0 10px;
    font: 400 var(--kh-size-card)/1.12 var(--kh-family-display);
    letter-spacing: -0.03em;
  }
  .letter h3 {
    font: 800 var(--kh-size-lead)/1.3 var(--kh-family-body);
    letter-spacing: 0;
    margin-bottom: 6px;
  }
  .read,
  .actions,
  .actions a,
  .end {
    display: flex;
    gap: 9px;
    align-items: center;
  }
  .read {
    color: var(--red);
    padding-top: 18px;
    font-size: var(--kh-size-body);
  }
  small {
    display: block;
    color: var(--kh-palette-fern);
    font-weight: 750;
    font-size: var(--kh-size-small);
  }
  #stories {
    position: sticky;
    top: var(--site-inset);
    transition: top var(--bar-duration) ease-out;
    background: var(--kh-palette-paper);
    z-index: 5;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 14px;
    margin: var(--space) 0 0;
    padding: 16px 0;
    border-block: 1px solid var(--kh-palette-sand);
    scroll-margin-top: 12px;
  }
  #stories small {
    margin-left: auto;
  }
  form {
    position: relative;
    flex: 1 1 245px;
    max-width: 385px;
  }
  input {
    border-radius: 50px;
    padding: 10px 12px 10px 46px;
    font-size: var(--kh-size-body);
    min-height: 46px;
  }
  form button {
    position: absolute;
    background: transparent;
    color: inherit;
    width: 44px;
    min-height: 44px;
    top: 1px;
    left: 1px;
  }
  .topics {
    display: flex;
    gap: 5px;
    overflow-x: auto;
    padding: 5px;
    scrollbar-width: thin;
  }
  .topics a {
    padding: 8px 14px;
    white-space: nowrap;
    font-size: var(--kh-size-label);
    border-radius: 40px;
    transition:
      background-color 0.16s ease,
      color 0.16s ease;
  }
  .topics a:hover {
    background: var(--kh-palette-cream);
  }
  .topics a[aria-current] {
    background: var(--kh-palette-pine);
    color: white;
  }
  .entries {
    margin-top: 0;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: clamp(22px, 2.4vw, 36px);
  }
  .section,
  .support {
    grid-column: 1/-1;
  }
  .section {
    margin-top: var(--space);
  }
  .section h2 {
    margin: 0;
  }
  .section p {
    margin-top: 10px;
    max-width: 68ch;
    font-size: var(--kh-size-body);
  }
  .story {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    background: var(--kh-palette-print);
    box-shadow:
      0 6px 22px #4524080d,
      0 1px 5px #45240809;
    border-radius: 17px;
    padding: 10px;
    min-width: 0;
  }
  .crop {
    overflow: hidden;
    border-radius: 11px;
  }
  .crop img {
    aspect-ratio: 1.43;
    object-position: 50% 37%;
  }
  .story:nth-child(even) .taped:before {
    rotate: -6deg;
    left: 33%;
  }
  .words {
    padding: 18px 12px 12px;
    display: flex;
    flex-direction: column;
    flex: 1;
  }
  .words p {
    font-size: var(--kh-size-body);
  }
  .words .read {
    margin-top: auto;
  }
  .note {
    background: linear-gradient(125deg, #fff8eb, var(--kh-palette-postcard));
    padding: clamp(16px, 2vw, 28px);
  }
  .note .words {
    padding: 0;
  }
  .mark {
    color: var(--red);
    margin-bottom: 20px;
    align-self: start;
    rotate: -9deg;
  }
  .memory {
    background: var(--kh-palette-mist);
  }
  .memory .mark,
  .memory .read {
    color: var(--kh-palette-fern);
  }
  .entries:has(> .note:first-of-type + .section) > .note:first-of-type {
    grid-column: 1/-1;
  }
  .support {
    grid-template-columns: minmax(140px, 22%) 1fr;
    background: var(--kh-palette-mist);
    margin: 12px 0;
    gap: var(--space);
  }
  .support img {
    aspect-ratio: 1;
    rotate: -3deg;
    border: 7px solid white;
    box-shadow: var(--kh-shadow-print);
  }
  .support p {
    max-width: 58ch;
  }
  .actions {
    margin-top: 20px;
    gap: 12px 24px;
    flex-wrap: wrap;
    font-size: var(--kh-size-body);
  }
  .actions a {
    color: var(--red);
  }
  .actions .action,
  .end button {
    width: auto;
    color: white;
    padding: 12px 22px;
  }
  .end {
    justify-content: center;
    flex-wrap: wrap;
    min-height: 52px;
    color: var(--kh-palette-fern);
    margin-top: var(--space);
    font-size: var(--kh-size-body);
  }
  .end a,
  .end :global(svg) {
    color: var(--red);
  }
  @media (min-width: 1051px) {
    .entries.pair {
      grid-template-columns: repeat(6, minmax(0, 1fr));
    }
    .entries.pair > .story {
      grid-column: span 2;
    }
    .entries.pair > .story:nth-of-type(-n + 2) {
      grid-column: span 3;
    }
    .entries.pair > .story:nth-of-type(-n + 2):not(.note) {
      display: grid;
      grid-template-columns: 42% 58%;
    }
    .entries.pair > .story:nth-of-type(-n + 2) :is(.crop, .crop img) {
      height: 100%;
    }
  }
  @media (max-width: 1050px) {
    .entries {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .topics {
      order: 3;
      width: 100%;
    }
    form {
      max-width: none;
    }
    .letter p {
      font-size: var(--kh-size-body);
    }
  }
  @media (max-width: 710px) {
    .letter,
    .support {
      grid-template-columns: 1fr;
      padding: 28px 20px 24px;
      gap: 22px;
    }
    figure {
      width: 92%;
      margin: auto;
      padding: 8px 8px 0;
    }
    figcaption {
      font-size: var(--kh-size-heading);
      padding: 8px;
    }
    .letter h2 {
      margin-bottom: 12px;
    }
    .letter .read {
      padding-top: 12px;
    }
    .support img {
      width: 128px;
      margin: auto;
    }
    .actions {
      justify-content: center;
      gap: 6px;
    }
    .entries {
      grid-template-columns: minmax(0, 1fr);
    }
    #stories {
      gap: 6px;
      padding: 12px 0;
    }
    #stories small {
      margin: 0;
      order: 4;
    }
    .topics {
      flex-wrap: wrap;
      padding: 0;
      gap: 4px;
    }
    .topics a {
      display: inline-flex;
      align-items: center;
      min-height: 44px;
      padding: 6px 10px;
      white-space: normal;
      overflow-wrap: anywhere;
    }
    .words {
      padding: 16px 8px 10px;
    }
    .note {
      padding: 22px;
    }
  }
</style>
