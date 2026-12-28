<script lang="ts">
  import type { Message } from '$lib/kai/chat'
  import { revealTab } from '$lib/navigation/tabMotion'
  let open = $state(false)
  let { line }: { line: Message } = $props()
</script>

{#if line.step}
  <div class="receipt" {@attach revealTab}>
    {#if line.entries?.length}
      <details bind:open>
        <summary>✓ {line.step}</summary>
        {#if open}{#each line.entries as entry, i (i)}<div>
              <strong>{entry.label}</strong>
              <p>{entry.value}</p>
            </div>{/each}{/if}
      </details>
    {:else}<strong>✓ {line.step}</strong>{/if}
    <p class="note">{line.text}</p>
  </div>
{:else}
  <div class={line.role === 'user' ? 'me' : 'bubble'} {@attach revealTab}>{line.text}</div>
{/if}

<style>
  .receipt {
    margin: 12px 0;
    max-width: 95%;
    overflow-wrap: anywhere;
  }
  .receipt > strong {
    color: #51665a;
    font-size: var(--kh-size-small);
    margin-inline: 6px;
  }
  .receipt > strong + .note {
    display: inline;
    margin: 0;
  }
  details {
    display: block;
    border: 1px solid var(--kh-border-divider);
    border-radius: 16px;
    background: white;
    padding: 10px 14px;
  }
  summary {
    font-weight: 800;
    cursor: pointer;
    padding: 4px 0;
  }
  details div {
    padding-top: 8px;
  }
  p {
    white-space: pre-wrap;
    margin: 4px 0;
  }
  .note {
    font-size: var(--kh-size-small);
    color: #51665a;
    margin: 6px 6px 12px;
    line-height: 1.45;
  }
  .me,
  .bubble {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    width: fit-content;
    max-width: 83%;
    border-radius: 17px 17px 17px 4px;
    background: white;
    border: 1px solid var(--kh-border-divider);
    padding: 11px 15px;
    margin-block: 12px;
  }
  .me {
    margin-left: auto;
    background: var(--kh-palette-mist);
    border-radius: 17px 17px 4px;
  }
</style>
