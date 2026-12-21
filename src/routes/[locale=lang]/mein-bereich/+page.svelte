<script lang="ts">
  import Plans from '$lib/Plans.svelte'
  import Update from '$lib/Update.svelte'
  import { giving } from '$lib/giving'
  let { data } = $props()
  let t = $derived(giving[data.locale])
</script>

<div class="finance">
  <a href={'/' + data.locale + '/mein-bereich/benachrichtigungen'}>{t.preferences} →</a>
  <Plans {data} />
  <h2>{t.updates}</h2>
  {#each data.posts as post (post.id)}
    <Update {post} locale={data.locale} />
    <a href={'/' + data.locale + '/mein-bereich/nachrichten/' + post.id}>{t.updates} →</a>
  {:else}<p>{t.empty}</p>{/each}
</div>
