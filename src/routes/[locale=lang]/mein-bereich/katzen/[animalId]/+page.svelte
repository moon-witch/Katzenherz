<script lang="ts">
  import { questions } from '$lib/questions'
  import { messages } from '$lib/i18n'
  import Update from '$lib/Update.svelte'
  import { giving } from '$lib/giving'
  let { data } = $props()
  let t = $derived(giving[data.locale])
</script>

<div class="finance">
  <a href={'/' + data.locale + '/mein-bereich'}>← {t.plans}</a>
  <h1>
    {data.locale === 'en' ? 'Time with' : data.locale === 'el' ? 'Μαζί με' : 'Zeit mit'}
    <em>{data.cat.name ?? messages[data.locale].colony}</em>
  </h1>
  <p>
    {data.cat.location}{#if data.cat.active}
      · {t.active}{/if}
  </p>
  {#if data.cat.ask}<a href={'/' + data.locale + '/mein-bereich/fragen/' + data.id}
      >{questions[data.locale].ask} →</a
    >{/if}
  {#each data.posts as post (post.id)}<Update {post} locale={data.locale} />{:else}<p>
      {data.cat.ask ? questions[data.locale].waiting : t.empty}
    </p>{/each}
</div>
