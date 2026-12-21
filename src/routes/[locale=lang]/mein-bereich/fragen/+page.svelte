<script lang="ts">
  import { messages } from '$lib/i18n'
  import { questions } from '$lib/questions'
  import { when } from '$lib/giving'
  let { data } = $props()
  let t = $derived(questions[data.locale]),
    base = $derived('/' + data.locale + '/mein-bereich')
</script>

<div class="finance">
  <a href={base}>← {messages[data.locale].login}</a>
  <h1>{t.list}</h1>
  <p>{t.privacy}</p>
  {#each data.items as item (item.id)}
    <a class="paper" href={base + '/fragen/' + item.animal + '/' + item.id}>
      {item.name ?? messages[data.locale].colony} · {item.location} · {item.closed
        ? t.closed
        : item.answered
          ? t.answered
          : t.open} · {when(data.locale, item.updated)} →</a
    >
  {:else}<p>{t.empty}</p>{/each}
  {#if data.cats.length}<h2>{t.new}</h2>
    {#each data.cats as cat (cat.id)}<a class="paper" href={base + '/fragen/' + cat.id}
        >{cat.name ?? messages[data.locale].colony} · {cat.location} →</a
      >{/each}
  {/if}
</div>

<style>
  .paper {
    display: flex;
    margin-bottom: 12px;
  }
</style>
