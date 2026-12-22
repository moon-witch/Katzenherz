<script lang="ts">
  import { archiveText } from '$lib/story'
  import { journey } from '$lib/journey'
  import { impact } from '$lib/impact'
  import { giving } from '$lib/giving'
  import Campaign from '$lib/Campaign.svelte'
  let { data } = $props()
</script>

<svelte:head><title>{journey[data.locale].projects} · KatzenHerz</title></svelte:head>
<h1>{journey[data.locale].projects} &amp; <em>{impact[data.locale].results}</em></h1>
<div class="projects">
  {#each data.campaigns ?? [] as campaign, i (campaign.id)}
    {#if !campaign.open && (i === 0 || data.campaigns?.[i - 1]?.open)}<h2>
        {impact[data.locale].results}
      </h2>{/if}
    <section class="paper">
      <Campaign {campaign} locale={data.locale} />
    </section>
  {:else}<p>{data.campaigns ? giving[data.locale].empty : journey[data.locale].failed}</p>{/each}
</div>
<a href={'/' + data.locale + '/spenden'}>{journey[data.locale].general} →</a>

{#if data.reports.length}
  <details class="archive">
    <summary>{archiveText(data.locale)[1]} · {data.reports.length}</summary>
    <p>{archiveText(data.locale)[2]}</p>
    <ul>
      {#each data.reports as item (item.entry)}
        <li>
          <a href={'/' + data.locale + '/aktuelles/' + item.entry} lang={item.language}
            >{item.title}</a
          ><small>{item.place}</small>
        </li>
      {/each}
    </ul>
  </details>
{/if}

<style>
  summary {
    display: list-item;
    padding: 12px 0;
    color: var(--kh-text-accent);
  }
  .archive {
    margin-top: 3rem;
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
  .projects h2 {
    grid-column: 1/-1;
  }
  .projects section {
    min-width: 0;
    width: 100%;
    max-width: none;
    padding: clamp(16px, 3vw, 34px);
  }
</style>
