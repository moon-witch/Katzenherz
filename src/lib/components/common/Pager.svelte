<script lang="ts">
  import { giving } from '$lib/giving'
  import type { Locale } from '$lib/i18n'
  let {
    older,
    newer,
    locale,
    cat,
  }: { cat?: string; older: string | null; newer: string | null; locale: Locale } = $props()
  let links = $derived(
    locale === 'en'
      ? ['Newer updates', 'Older updates']
      : locale === 'el'
        ? ['Νεότερες ενημερώσεις', 'Παλαιότερες ενημερώσεις']
        : ['Neuere Beiträge', 'Ältere Beiträge'],
  )
  let prefix = $derived(cat ? '?cat=' + cat + '&' : '?')
</script>

{#if older || newer}
  <nav aria-label={giving[locale].updates}>
    {#if newer}<a data-sveltekit-reload rel="prev" href={prefix + 'newer=' + newer + '#updates'}
        >← {links[0]}</a
      >{/if}
    {#if older}<a data-sveltekit-reload rel="next" href={prefix + 'older=' + older + '#updates'}
        >{links[1]} →</a
      >{/if}
  </nav>
{/if}

<style>
  nav {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    margin: 1.5rem 0;
  }
  a {
    display: flex;
    align-items: center;
    min-height: 44px;
    background: white;
    border: 1px solid var(--kh-palette-rose);
    color: var(--kh-palette-rose);
    border-radius: 24px;
    padding: 8px 16px;
  }
  a[rel='next'] {
    margin-left: auto;
  }
</style>
