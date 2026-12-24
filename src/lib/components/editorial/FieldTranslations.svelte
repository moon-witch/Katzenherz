<script lang="ts">
  import type { Snippet } from 'svelte'
  import { alternatives } from '$lib/profile'
  import { languages } from '$lib/association'
  let { fields }: { fields: Snippet<[(typeof alternatives)[number]]> } = $props()
  const group = $props.id()
</script>

<div class="versions">
  <h2>Übersetzungen</h2>
  <p>
    Öffne eine Sprache zum Bearbeiten. Fehlt bei der Freigabe eine Übersetzung, erscheint der
    deutsche Text mit Hinweis.
  </p>
  {#each alternatives as lang (lang)}
    <details name={group}>
      <summary>{languages[lang]}</summary>
      <div class="translated">{@render fields(lang)}</div>
    </details>
  {/each}
</div>

<style>
  .versions p {
    margin: 0 0 12px;
    color: #496054;
    font-size: 15px;
    line-height: 1.5;
  }
  .translated {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
    padding-block: 12px;
  }
  details + details {
    margin-top: 6px;
  }
</style>
