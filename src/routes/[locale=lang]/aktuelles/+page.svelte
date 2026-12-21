<script lang="ts">
  import { messages } from '$lib/i18n'
  import PageIntro from '$lib/PageIntro.svelte'
  import { association } from '$lib/association'
  import { impact } from '$lib/impact'
  import { giving, when } from '$lib/giving'
  let { data } = $props()
  let locale = $derived(data.locale)
</script>

<svelte:head><title>{impact[locale].news} · KatzenHerz</title></svelte:head>
<PageIntro
  {locale}
  fields={data.pages.aktuelles?.fields ?? association[locale].aktuelles}
  language={data.pages.aktuelles?.language ?? locale}
/>
<div class="grid">
  {#each data.stories as item (item.kind + item.id)}
    <a class="paper" href={'/' + locale + '/' + item.kind + '/' + item.id}>
      {#if item.image}<img src={'/api/stories/' + item.image + '?w=480'} alt="" />{/if}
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
  .grid {
    grid-template-columns: repeat(auto-fit, minmax(min(320px, 100%), 1fr));
  }
  img {
    width: 100%;
    aspect-ratio: 1.35;
    object-fit: cover;
  }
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
