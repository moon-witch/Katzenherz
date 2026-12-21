<script lang="ts">
  import Card from '$lib/Card.svelte'
  import { messages } from '$lib/i18n'
  let { data } = $props()
  let t = $derived(messages[data.locale])
</script>

<h1>{t.saved}</h1>
<div class="grid">
  {#each data.cats as cat (cat.id)}<Card {cat} locale={data.locale} />{:else}<div>
      <p>{t.empty}</p>
      <a href={'/' + data.locale + '/katzen'}>{t.cats} →</a>
    </div>{/each}
</div>
