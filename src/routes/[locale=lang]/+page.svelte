<script lang="ts">
  import SearchHead from '$lib/SearchHead.svelte'
  import { labels } from '$lib/search'
  import { mediaURL } from '$lib/profile'
  import HomeSelection from '$lib/HomeSelection.svelte'
  import Work from '$lib/Work.svelte'
  import Deck from '$lib/Deck.svelte'
  import { journey, appeal, day } from '$lib/journey'
  import { messages } from '$lib/i18n'
  import { association } from '$lib/association'
  import { mission } from '$lib/mission'
  import Icon from '$lib/Icon.svelte'
  import { money, giving } from '$lib/giving'
  import { impact } from '$lib/impact'
  let { data } = $props()
  let l = $derived(data.locale),
    base = $derived(data.prefix),
    j = $derived(journey[l]),
    site = $derived(association[l]),
    t = $derived(messages[l])
  let selected = $state(''),
    active = $derived(data.deck.find((c) => c.id === selected) ?? data.deck[0])
  export const snapshot = {
    capture: () => selected,
    restore: (id: string) => {
      selected = id
    },
  }
  let c = $derived(data.appeals.find((a) => a.id === data.home.campaign?.id) ?? data.appeals[0]),
    item = $derived(c && appeal(c, l, base)),
    other = $derived(
      data.appeals
        .filter((a) => a.id !== c?.id)
        .slice(0, 2)
        .map((a) => appeal(a, l, base)),
    )
  const icons = ['bowl', 'care', 'mail'] as const
  let all = $derived(base + '/katzen')
</script>

<SearchHead
  heading={labels(l).home}
  body={mission[l].intro}
  photo={data.deck[0]?.photo ? mediaURL(data.deck[0].photo) : ''}
  alt={data.deck[0]?.alt}
/>

{#if item}<a class="rapid" href={item.href}
    >{#if item.src}<img src={item.src} alt="" />{/if}<strong
      ><small
        >{j.project}{item.demo ? ' · ' + j.demo : ''}{item.lang !== l
          ? ' · ' + t.fallback
          : ''}</small
      ><span lang={item.lang}>{item.title}</span></strong
    >→</a
  >{/if}
{#if active}<Deck home cats={data.deck} locale={l} {active} choose={(id) => (selected = id)} />
{:else}<section class="empty">
    <h1>{site.verein[0]}</h1>
    <p>
      {#if data.pages.verein && data.pages.verein.language !== l}<small>{t.fallback}</small
        >{/if}<span lang={data.pages.verein?.language ?? l}
        >{data.pages.verein?.fields[1] ?? site.verein[1]}</span
      >
      {mission[l].intro}
    </p>
    <a href={base + '#arbeit'}>{site.nav.arbeit}</a>
  </section>{/if}
{#if item}
  <article class="current" id="hauptaktion">
    {#if item.src}<figure><img src={item.src} alt={item.alt ?? ''} lang={item.lang} /></figure>{/if}
    <div>
      <small><b>{j.project}</b>{item.lang !== l ? ' · ' + t.fallback : ''}</small>
      <h2 lang={item.lang}>{item.title}</h2>
      <p lang={item.lang}>{item.purpose}</p>
      <small>{giving[l].by} {day(c, l)}{item.demo ? ' · ' + j.demo : ''}</small>
    </div>
    <div class="target">
      <div>
        <strong>{money(l, c.total)}</strong> <span>{giving[l].goal} {money(l, c.target)}</span>
      </div>
      <progress
        aria-label={giving[l].goal}
        max={c.target}
        value={Math.max(0, Math.min(c.total, c.target))}
      ></progress>
      <a class="action" href={item.href}>{j.open}</a>
    </div>
  </article>
  {#if other.length}<div class="more">
      {#each other as a (a.href)}<a href={a.href}
          >{#if a.src}<img src={a.src} alt="" />{/if}<span lang={a.lang}>{a.title}</span>{a.demo
            ? ' · ' + j.demo
            : ''}{a.lang !== l ? ' · ' + t.fallback : ''}</a
        >{/each}<a href={base + '/helfen#aktionen'}>{j.more} ({data.count})</a>
    </div>{/if}
{:else if data.unavailable}<p role="status">{j.failed}</p>{:else if data.results}<a
    href={base + '/helfen#ergebnisse'}>{j.projects} · {impact[l].results}</a
  >{/if}
<section class="mission">
  {#if active && data.pages.verein}<p>
      {#if data.pages.verein.language !== l}<small>{t.fallback}</small>{/if}<span
        lang={data.pages.verein.language}>{data.pages.verein.fields[1]}</span
      >
    </p>{/if}
  <h2>{site.impact}</h2>
  <div class="points">
    {#each mission[l].items as row, i (row[0])}<div>
        <span><Icon name={icons[i]} size={26} /></span>
        <div>
          <h3>{row[0]}</h3>
          <p>{row[1]}</p>
        </div>
      </div>{/each}
  </div>
  <div class="more"><a class="action" href={all}>{j.all}</a></div>
</section>
<Work locale={l} revision={data.pages.arbeit} /><HomeSelection home={data.home} locale={l} />

<style>
  .empty {
    padding: 4%;
    background: var(--kh-surface-deck);
    border-radius: 22px;
    margin-bottom: 24px;
  }
  .rapid {
    display: none;
  }
  .current {
    display: grid;
    grid-template-columns: 20% minmax(0, 1fr) 29%;
    gap: 3%;
    align-items: center;
    padding: 16px 3%;
    background: #edf1e8;
    border-radius: 22px;
  }
  .current:not(:has(figure)) {
    grid-template-columns: minmax(0, 1fr) 29%;
  }
  figure {
    margin: 0;
    transform: rotate(-3deg);
    border: 7px solid #fffef9;
    box-shadow: var(--kh-shadow-print);
  }
  figure img {
    display: block;
    width: 100%;
    aspect-ratio: 1.9;
    object-fit: cover;
  }
  h2 {
    font:
      400 clamp(29px, 2.7vw, 40px)/1.14 Georgia,
      serif;
    letter-spacing: -0.04em;
  }
  .current h2 {
    font-size: clamp(24px, 2.1vw, 32px);
    line-height: 1.18;
    margin: 5px 0;
  }
  .current p {
    margin: 4px 0;
    display: -webkit-box;
    line-clamp: 3;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .target > div,
  .more {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
  }
  .target span,
  .target strong {
    white-space: nowrap;
  }
  progress {
    display: block;
    width: 100%;
    accent-color: var(--kh-palette-rose);
    height: 16px;
    margin: 6px 0;
  }
  .action {
    width: auto;
    font-size: 16px;
    padding: 10px 24px;
    min-height: 44px;
  }
  .current .action {
    width: 100%;
    padding: 10px;
  }
  .mission {
    margin: 52px 0 0;
  }
  .points {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 3%;
  }
  .points > div {
    display: flex;
    gap: 14px;
  }
  .points span {
    display: grid;
    place-items: center;
    flex: none;
    width: 50px;
    height: 50px;
    border-radius: 50%;
    background: var(--kh-palette-cream);
    color: var(--kh-text-accent);
  }
  h3,
  .points p {
    margin: 0 0 6px;
  }
  .more {
    gap: 8px 24px;
    justify-content: start;
    margin-top: 20px;
  }
  a:not(.action) {
    color: var(--kh-text-accent);
  }
  .rapid img,
  .more img {
    width: 38px;
    height: 38px;
    object-fit: cover;
    border-radius: 50%;
    margin-right: 6px;
  }
  @media (min-width: 1151px) and (max-height: 940px) {
    .current {
      padding: var(--kh-space-8) 3%;
    }
    .target {
      align-self: start;
    }
  }
  @media (max-width: 1150px) {
    .rapid {
      display: flex;
      gap: 6px;
      padding: 6px 10px;
      border-radius: 14px;
      background: #edf1e8;
      font-size: 14px;
      margin: 0 0 10px;
      line-height: 1.2;
    }
    .rapid strong {
      flex: 1;
      color: var(--kh-text-primary);
    }
    .rapid small {
      display: block;
      font-size: 12px;
    }
    .current {
      grid-template-columns: 26% auto;
      row-gap: 12px;
    }
    .target {
      grid-column: 1/-1;
    }
  }
  @media (max-width: 760px) {
    .current {
      display: block;
      padding: 18px;
    }
    figure {
      margin: 4px 5px 20px;
    }
    .target {
      margin-top: 18px;
    }
    .mission {
      margin: 36px 0 0;
    }
    .points {
      grid-template-columns: auto;
      gap: 12px;
    }
  }
</style>
