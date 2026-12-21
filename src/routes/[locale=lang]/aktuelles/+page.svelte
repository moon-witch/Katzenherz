<script lang="ts">
  import { messages } from '$lib/i18n'
  import { impact } from '$lib/impact'
  import { giving, when } from '$lib/giving'
  let { data } = $props()
  let locale = $derived(data.locale)
</script>

<h1>{impact[locale].news}</h1>
<div class="grid">
  {#each data.stories as item (item.kind + item.id)}
    <a class="paper" href={'/' + locale + '/' + item.kind + '/' + item.id}>
      <small
        >{when(locale, item.published)} · {item.kind === 'erinnerung'
          ? locale === 'en'
            ? 'In memory'
            : locale === 'el'
              ? 'Στη μνήμη'
              : 'In Erinnerung'
          : impact[locale].news}</small
      >
      <strong lang={item.fallback ? 'de' : locale}>{item.title ?? messages[locale].colony} →</strong
      >
      {#if item.fallback}<small>{messages[locale].fallback}</small>{/if}
    </a>
  {:else}<p>{giving[locale].empty}</p>{/each}
</div>

<style>
  a {
    display: grid;
    gap: 8px;
  }
  strong {
    font:
      400 1.65rem Georgia,
      serif;
  }
</style>
