<script lang="ts">
  import ChatLine from './ChatLine.svelte'
  import type { Message } from '$lib/kai/chat'
  let { lines }: { lines: Message[] } = $props()
  // Keep the latest exchange visible. Folding is presentational only.
  const cut = $derived(
    lines.at(-1)?.step && (lines.at(-2)?.step || lines.length >= 3)
      ? lines.length - 1
      : lines.length > 3
        ? lines.length - 2
        : 0,
  )
</script>

{#if cut}
  <details class="earlier">
    <summary>Bisheriger Chat</summary>
    {#each lines.slice(0, cut) as line, i (i)}<ChatLine {line} />{/each}
  </details>
{/if}
{#each lines.slice(cut) as line, i (i + cut)}<ChatLine {line} />{/each}

<style>
  .earlier {
    margin: 0 0 4px;
    overflow-wrap: anywhere;
  }
  summary {
    display: list-item;
    list-style-position: inside;
    cursor: pointer;
    font-size: var(--kh-size-label);
    font-weight: 750;
    color: var(--kh-palette-berry);
    padding: 10px 4px;
    min-height: 44px;
  }
</style>
