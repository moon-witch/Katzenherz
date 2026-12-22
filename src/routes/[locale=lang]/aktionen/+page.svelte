<script lang="ts">
  import { journey } from '$lib/journey'
  import { impact } from '$lib/impact'
  import { giving } from '$lib/giving'
  import Campaign from '$lib/Campaign.svelte'
  let { data } = $props()
</script>

<svelte:head><title>{journey[data.locale].projects} · KatzenHerz</title></svelte:head>
<h1>{journey[data.locale].projects} &amp; <em>{impact[data.locale].results}</em></h1>
<div class="projects">
  {#each data.campaigns as campaign (campaign.id)}<section class="paper">
      <Campaign {campaign} locale={data.locale} />
    </section>
  {:else}<p>{giving[data.locale].empty}</p>{/each}
</div>
<a href={'/' + data.locale + '/spenden'}>{journey[data.locale].general} →</a>

<style>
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
