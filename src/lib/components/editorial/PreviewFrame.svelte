<script lang="ts">
  import { page } from '$app/state'
  import { locales } from '$lib/i18n'
  import { languages } from '$lib/association'
  import type { Snippet } from 'svelte'
  let { version, children }: { version?: string | null; children: Snippet } = $props()
</script>

{#if version && version === page.url.searchParams.get('vorschau')}
  <header>
    <strong>Private Vorschau · noch nicht veröffentlicht</strong>
    <p>Zur Prüfung und Freigabe zurück zum Gespräch wechseln.</p>
    <nav aria-label="Vorschausprache">
      {#each locales as lang (lang)}<a
          href={page.url.pathname + '?vorschau=' + version + '&lang=' + lang}
          aria-current={(page.url.searchParams.get('lang') ?? 'de') === lang ? 'page' : undefined}
          >{languages[lang]}</a
        >{/each}
    </nav>
  </header>
  {@render children()}
{:else}<p role="alert">
    Diese Vorschau ist nicht mehr aktuell. Öffne den Entwurf erneut im Chat.
  </p>{/if}

<style>
  header {
    background: var(--kh-palette-mist);
    padding: 16px 20px;
    border-radius: 20px;
    margin-bottom: 24px;
  }
  p {
    margin: 6px 0;
  }
  nav {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 16px;
  }
  a {
    padding: 10px 0;
    min-height: 44px;
  }
  a[aria-current] {
    color: var(--kh-palette-rose);
    text-decoration: underline;
  }
</style>
