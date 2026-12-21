<script lang="ts">
  import { impact } from '$lib/impact'
  import { giving } from '$lib/giving'
  import Campaign from '$lib/Campaign.svelte'
  let { data } = $props()
</script>

<h1>{impact[data.locale].campaigns} &amp; <em>{impact[data.locale].results}</em></h1>
<div class="grid">
  {#each data.campaigns as campaign (campaign.id)}<section class="paper">
      <Campaign {campaign} locale={data.locale} />
    </section>
  {:else}<p>{giving[data.locale].empty}</p>{/each}
</div>
<a href={'/' + data.locale + '/spenden'}>{giving[data.locale].donate} →</a>
