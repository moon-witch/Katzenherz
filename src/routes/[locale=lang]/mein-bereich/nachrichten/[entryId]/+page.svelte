<script lang="ts">
  import { questions } from '$lib/account/questions'
  import Update from '$lib/components/account/Update.svelte'
  import { giving } from '$lib/giving'
  let { data } = $props()
  let t = $derived(giving[data.locale])
</script>

<div class="finance">
  <a href={data.prefix + '/mein-bereich/fragen'}>← {questions[data.locale].list}</a>
  <h1>{t.updates}</h1>
  {#each data.posts as post (post.id)}<Update letter {post} locale={data.locale} /><a
      href={data.prefix + '/mein-bereich/katzen/' + post.animal}>{post.name} · {t.plans}</a
    >{:else}<p>
      {t.empty}
    </p>{/each}
</div>
