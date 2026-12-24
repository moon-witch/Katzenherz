<script lang="ts">
  import SearchHead from '$lib/SearchHead.svelte'
  import { archiveText } from '$lib/editorial/story'
  import { journey } from '$lib/journey'
  import { impact } from '$lib/impact'
  import { page } from '$app/state'
  import { goto } from '$app/navigation'
  import { onMount } from 'svelte'
  import Association from '$lib/components/public/Association.svelte'
  import { association } from '$lib/association'
  import { giving } from '$lib/giving'
  import Campaign from '$lib/components/giving/Campaign.svelte'
  let { data } = $props()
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
  questions={association[data.locale].faq}
/>

<Association section="helfen" locale={data.locale} revision={data.pages.helfen}>
  {#snippet projects()}
    <div id="aktionen">
      {#if open.length}
        <h2 class="campaign-heading">{association[data.locale].campaigns}</h2>
        <div class="projects">
          {#each open as campaign (campaign.id)}
            <section class="paper"><Campaign {campaign} locale={data.locale} /></section>
          {/each}
        </div>
      {:else if !data.campaigns}<p role="status">{journey[data.locale].failed}</p>{/if}
    </div>
  {/snippet}
</Association>
<section id="ergebnisse">
  <h2>{impact[data.locale].results}</h2>
  {#if past.length}
    <div class="projects">
      {#each past as campaign (campaign.id)}
        <section class="paper"><Campaign {campaign} locale={data.locale} /></section>
      {/each}
    </div>
  {:else if !data.reports.length && data.campaigns}<p>{giving[data.locale].empty}</p>{/if}
  {#if data.reports.length}
    <details class="archive" open={results}>
      <summary>{archiveText(data.locale)[1]} · {data.reports.length}</summary>
      <p>{archiveText(data.locale)[2]}</p>
      <ul>
        {#each data.reports as item (item.entry)}
          <li>
            <a href={data.prefix + '/aktuelles/' + item.entry} lang={item.language}>{item.title}</a
            ><small>{item.place}</small>
          </li>
        {/each}
      </ul>
    </details>
  {/if}
</section>

<style>
  #aktionen,
  #ergebnisse {
    margin-top: 32px;
  }
  #aktionen:empty {
    margin: 0;
  }
  summary {
    display: list-item;
    padding: 12px 0;
    color: var(--kh-text-accent);
  }
  .archive {
    margin-top: 1rem;
  }
  .archive ul {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
    gap: 1.2rem;
    list-style: none;
    padding: 0;
  }
  .archive li {
    display: grid;
    align-content: start;
    gap: 0.3rem;
  }
  .archive a {
    padding: 0.75rem 0;
    color: var(--kh-text-accent);
    overflow-wrap: anywhere;
  }
  .projects {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 440px), 1fr));
    gap: 22px;
    margin-bottom: 24px;
  }

  .projects section {
    min-width: 0;
    width: 100%;
    max-width: none;
    padding: clamp(16px, 3vw, 34px);
  }
</style>
