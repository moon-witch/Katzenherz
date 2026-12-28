<script lang="ts">
  import { placeName } from '$lib/places'
  import { campaignMoney } from '$lib/giving'
  import SearchHead from '$lib/SearchHead.svelte'
  import { archiveText } from '$lib/editorial/story'
  import { journey, appeal, day } from '$lib/journey'
  import { page } from '$app/state'
  import { goto } from '$app/navigation'
  import { onMount } from 'svelte'
  import Association from '$lib/components/public/Association.svelte'
  import { association } from '$lib/association'
  import { giving } from '$lib/giving'
  import { helpFaq } from '$lib/helpFaq'
  import { helpCopy } from '$lib/helpCopy'
  import { homeCopy } from '$lib/homeCopy'
  import { journal } from '$lib/homeJournal'
  import { messages } from '$lib/i18n'
  import Icon from '$lib/Icon.svelte'
  import type { Campaign } from '$lib/server/content/campaigns'
  import '$lib/motion/appeal.css'
  let { data } = $props()
  const l = $derived(data.locale)
  const g = $derived(giving[l])
  const t = $derived(helpCopy[l])
  function progress(c: Campaign) {
    return Math.max(0, Math.min(100, (c.total / c.target) * 100))
  }
  let open = $derived(data.campaigns?.filter((c) => c.open) ?? [])
  let past = $derived(data.campaigns?.filter((c) => !c.open) ?? [])
  let results = $derived(['#ergebnisse', '#archive', '#archiv', '#results'].includes(page.url.hash))
  onMount(() => {
    const url = new URL(location.href)
    if (url.searchParams.has('legacyCampaigns')) {
      url.searchParams.delete('legacyCampaigns')
      url.hash = results ? 'ergebnisse' : 'aktionen'
      void goto(url, { replaceState: true })
    }
  })
  let metaFields = $derived(data.pages.helfen?.fields ?? association[data.locale].helfen)
</script>

<SearchHead
  heading={metaFields[0]}
  body={metaFields[1]}
  language={data.pages.helfen?.language}
  type="CollectionPage"
  questions={[helpFaq[l].cancel[0], helpFaq[l].cancel.slice(1).join(' ')]}
/>

{#snippet fund(c: Campaign, item: ReturnType<typeof appeal>, percent: number)}
  <section class={['fund', { done: !c.open, illustrated: item.src }]}>
    {#if item.src}<img src={item.src} loading="lazy" alt={item.alt ?? ''} lang={item.lang} />{/if}
    <div class="content">
      <small>
        {item.demo ? journey[l].demo + ' · ' : ''}{c.open ? g.by : g.closed}
        {day(c, l)}
        {item.lang !== l ? ' · ' + messages[l].fallback : ''}
      </small>
      <h2>
        <a href={item.href} lang={item.lang}
          >{item.title}{#if !c.open}<Icon name="arrow" size={21} />{/if}</a
        >
      </h2>
      <p lang={item.lang}>{item.purpose}</p>
      <div class="meter">
        <div class="numbers">
          <strong>{campaignMoney(l, c.total, data)}</strong><span
            >{g.goal} {campaignMoney(l, c.target, data)}</span
          >
        </div>
        <div
          class="appeal-track"
          role="progressbar"
          aria-label={g.goal + ' · ' + item.title}
          aria-valuenow={percent}
          aria-valuetext={new Intl.NumberFormat(l, {
            style: 'percent',
            maximumFractionDigits: 1,
          }).format(percent / 100)}
          style:--raised={percent + '%'}
        >
          <div><span><Icon name="paw" size={16} /></span></div>
        </div>
        {#if c.total > 0}<span class="thanks"
            >{c.total >= c.target ? journal[l].reached : homeCopy[l].thanks}</span
          >{/if}
        {#if c.open}<a
            class="action"
            href={item.href + '#donation'}
            aria-label={journey[l].give + ' · ' + item.title}>{journey[l].give}</a
          >
        {:else if data.updates[c.id]}
          <a class="report" href={data.prefix + '/aktuelles/' + data.updates[c.id].entry}
            ><span lang={data.updates[c.id].language}>{data.updates[c.id].title}</span><Icon
              name="arrow"
              size={18}
            /></a
          >
        {/if}
      </div>
    </div>
  </section>
{/snippet}
<Association section="helfen" locale={l} revision={data.pages.helfen}>
  {#snippet projects()}
    <div id="aktionen" tabindex="-1">
      {#if open.length}
        <h2 class="campaign-heading">{association[l].campaigns}</h2>
        <div class="projects">
          {#each open as campaign (campaign.id)}{@render fund(
              campaign,
              appeal(campaign, l, data.prefix),
              progress(campaign),
            )}{/each}
        </div>
      {:else if !data.campaigns}<p role="status">{journey[l].failed}</p>{/if}
    </div>
    <section id="ergebnisse">
      {#if past.length || data.reports.length}<h2>{t.results[0]} <em>{t.results[1]}</em></h2>{/if}
      {#if past.length}
        <p>{t.thanks}</p>
        <div class="projects">
          {#each past as campaign (campaign.id)}{@render fund(
              campaign,
              appeal(campaign, l, data.prefix),
              progress(campaign),
            )}{/each}
        </div>
      {/if}
      {#if data.reports.length}
        <details class="archive" open={results}>
          <summary
            >{archiveText(l)[1]} · {data.reports.length}<Icon name="arrow" size={18} /></summary
          >
          <div>
            <p>{archiveText(l)[2]}</p>
            <ul>
              {#each data.reports as item (item.entry)}
                <li>
                  <a href={data.prefix + '/aktuelles/' + item.entry} lang={item.language}
                    >{item.title}</a
                  ><small>{placeName(item.place, l)}</small>
                </li>
              {/each}
            </ul>
          </div>
        </details>
      {/if}
    </section>
  {/snippet}
</Association>

<style>
  #aktionen:has(> *),
  #ergebnisse:has(> *) {
    margin-top: var(--breath);
  }
  h2 {
    margin: 0;
    text-align: center;
    text-wrap: balance;
    font-size: var(--kh-size-section);
  }
  em {
    font-size: var(--kh-size-accent);
  }
  em:lang(el),
  .thanks:lang(el) {
    font-family: var(--kh-family-accent-el);
  }
  #ergebnisse > p {
    text-align: center;
    margin: 14px auto;
    max-width: 60ch;
  }
  .projects {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 440px), 1fr));
    gap: var(--gap);
    margin-top: var(--gap);
    align-items: start;
  }
  .fund {
    background: var(--kh-palette-print);
    border-radius: var(--round);
    box-shadow: 0 6px 24px #4524080c;
    min-width: 0;
    padding: clamp(20px, 2.4vw, 36px);
    border: 1px solid var(--kh-palette-sand);
  }
  .fund:not(.illustrated) {
    background: var(--kh-palette-postcard);
    border-color: transparent;
  }
  #ergebnisse .projects {
    grid-auto-rows: 1fr;
    align-items: stretch;
  }
  .fund.done,
  .done .content {
    display: flex;
    flex-direction: column;
  }
  .done .content {
    flex: 1;
  }
  .done .meter {
    margin-top: auto;
    padding-top: 22px;
  }
  .fund.done {
    background: var(--kh-palette-mist);
    border-color: transparent;
  }
  .fund h2 {
    text-align: left;
    margin: 6px 0 10px;
    font-size: var(--kh-size-card);
  }
  .fund h2 a {
    gap: 10px;
    font-weight: inherit;
  }
  a:hover,
  summary:hover {
    color: var(--kh-palette-berry);
    text-decoration: none;
  }
  .fund img {
    border-radius: 14px;
    display: block;
    width: 100%;
    aspect-ratio: 2.35;
    object-fit: cover;
    object-position: 50% 40%;
    margin-bottom: 20px;
  }
  .fund p {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 4;
    line-clamp: 4;
    overflow: hidden;
    margin: 0;
    line-height: 1.55;
  }
  .meter {
    margin-top: 22px;
  }
  .numbers {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: baseline;
    gap: 6px;
  }
  .numbers strong {
    font-size: var(--kh-size-heading);
  }
  small,
  .numbers span {
    color: var(--kh-palette-fern);
    font-weight: 700;
  }
  .thanks {
    font: 600 var(--kh-size-entry)/1.1 var(--kh-family-hand);
    margin-bottom: 10px;
    display: block;
    color: var(--red);
  }
  .action {
    width: auto;
    padding-inline: 22px;
  }
  .action:hover {
    color: white;
  }
  .report,
  summary {
    gap: 9px;
    color: var(--red);
  }
  .archive {
    margin-top: 22px;
  }
  summary {
    display: flex;
    justify-content: center;
    min-height: 52px;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  summary :global(svg) {
    rotate: 90deg;
  }
  details[open] summary :global(svg) {
    rotate: -90deg;
  }
  .archive p {
    text-align: center;
  }
  ul {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 310px), 1fr));
    gap: 12px 24px;
    list-style: none;
    padding: 0;
  }
  li {
    display: grid;
    align-content: start;
    padding: 10px 16px 14px;
    background: var(--kh-palette-postcard);
    border-radius: 14px;
  }
  li a {
    color: var(--red);
  }
  @media (min-width: 761px) {
    .fund:only-child.illustrated {
      display: grid;
      grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
      align-items: center;
      gap: var(--gap);
    }
    .fund:only-child img {
      aspect-ratio: 1.52;
      margin-bottom: 0;
    }
    .fund:only-child:not(.illustrated) .content {
      display: grid;
      grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
      gap: 0 var(--gap);
      align-items: center;
    }
    .fund:only-child:not(.illustrated) .meter {
      grid-column: 2;
      grid-row: 1/4;
      margin: 0;
    }
  }
  @media (max-width: 760px) {
    .action {
      width: 100%;
    }
  }
</style>
