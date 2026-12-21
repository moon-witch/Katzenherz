<script lang="ts">
  import { messages } from '$lib/i18n'
  import { giving, when } from '$lib/giving'
  let { data } = $props()
</script>

<h1>{data.locale === 'en' ? 'In memory' : data.locale === 'el' ? 'Στη μνήμη' : 'In Erinnerung'}</h1>
<div class="grid">
  {#each data.stories as item (item.animal)}
    <a class="paper" href={'/' + data.locale + '/erinnerung/' + item.animal}
      >{item.name ?? messages[data.locale].colony} · {when(data.locale, item.published)} →</a
    >
  {:else}<p>{giving[data.locale].empty}</p>{/each}
</div>
