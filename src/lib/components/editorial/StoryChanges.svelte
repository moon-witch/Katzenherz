<script lang="ts">
  import { storyChanges } from '$lib/editorial/storyChanges'
  let {
    before,
    after,
    compact = false,
  }: { before: string; after: string; compact?: boolean } = $props()
  let parts = $derived(storyChanges(before, after))
</script>

{#key after}
  <div class="comparison">
    {#if before === after}
      <small>Geschichte unverändert</small>
      <p>{after}</p>
    {:else}
      {#if !compact}<div class="legend">
          {#if parts.some((p) => p.removed)}<span class="removed">Entfernt</span>{/if}
          {#if parts.some((p) => p.added)}<span class="added">Hinzugefügt</span>{/if}
          {#if parts.some((p) => p.removed && p.added)}<span>→ Geändert</span>{/if}
        </div>{/if}
      <p>
        {#each parts as part, i (i)}{part.same}{#if part.removed}<del class="removed"
              >{part.removed}</del
            >{/if}{#if part.removed && part.added}<span aria-label="ersetzt durch" role="img">
              →
            </span>{/if}{#if part.added}<ins class="added">{part.added}</ins>{/if}{/each}
      </p>
      {#if !compact}<details>
          <summary>Neue Fassung lesen</summary>
          <p>{after}</p>
        </details>
        <details>
          <summary>Bisherige Geschichte anzeigen</summary>
          <p>{before}</p>
        </details>{/if}
    {/if}
  </div>
{/key}

<style>
  .comparison {
    white-space: normal;
    overflow-wrap: anywhere;
  }
  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    font-size: var(--kh-size-small);
    font-weight: 750;
    margin-top: 8px;
  }
  p {
    white-space: pre-wrap;
    line-height: 1.7;
    margin: 10px 0;
  }
  .added,
  .removed {
    border-radius: 4px;
    color: var(--kh-palette-pine);
    padding-block: 2px;
  }
  .added {
    background: #d7edda;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .removed {
    background: #f9dce1;
    text-decoration: line-through;
  }
  summary {
    cursor: pointer;
    color: var(--kh-palette-berry);
    font-weight: 750;
    padding-block: 10px;
  }
</style>
