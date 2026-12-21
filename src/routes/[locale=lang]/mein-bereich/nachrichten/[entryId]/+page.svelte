<script lang="ts">
  import Update from '$lib/Update.svelte'
  import { giving } from '$lib/giving'
  let { data } = $props()
  let t = $derived(giving[data.locale])
</script>

<div class="finance">
  <a href={'/' + data.locale + '/mein-bereich'}>← {t.plans}</a>
  <h1>{t.updates}</h1>
  {#each data.posts as post (post.id)}<Update letter {post} locale={data.locale} />{:else}<p>
      {t.empty}
    </p>{/each}
</div>
