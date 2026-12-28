<script lang="ts">
  import type { Snippet } from 'svelte'
  import { disclosure } from '$lib/motion/disclosure'
  let {
    title,
    detail,
    children,
    open = false,
  }: { title: string; detail?: string; children: Snippet; open?: boolean } = $props()

  // The title can change while typing. Keep the native toggle independent of it.
  let expanded = $derived(open)

  // Validation happens before submit and invalid events don't bubble.
  function validation(section: HTMLDetailsElement) {
    function reveal(event: Event) {
      if (!(event.target instanceof HTMLElement) || !section.getClientRects().length) return
      for (let node: HTMLElement | null = event.target; node; node = node.parentElement) {
        if (node instanceof HTMLDetailsElement) node.open = true
        if (node === section) break
      }
    }
    section.addEventListener('invalid', reveal, true)
    return () => section.removeEventListener('invalid', reveal, true)
  }
</script>

<details class="form-section" bind:open={expanded} {@attach disclosure} {@attach validation}>
  <summary
    ><h2>
      {title}{#if detail}<small>{detail}</small>{/if}
    </h2></summary
  >
  <div class="panel"><div class="body">{@render children()}</div></div>
</details>

<style>
  .form-section {
    min-width: 0;
    border: 1px solid var(--kh-border-divider);
    border-radius: 14px;
    background: white;
  }
  .body {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
    padding: 14px 12px;
    overflow-wrap: anywhere;
  }
  .body > :global(label) {
    line-height: 1.45;
  }
  .body > :global(p) {
    margin: 0;
    max-width: 66ch;
  }
  .form-section > summary > h2 {
    font: inherit;
    letter-spacing: normal;
    color: inherit;
    margin: 0;
  }
  summary small {
    display: block;
    margin-top: 3px;
    font-weight: 550;
    color: var(--kh-text-secondary);
    font-size: var(--kh-size-label);
    line-height: 1.45;
  }
  summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    min-height: 48px;
    padding: 10px 12px;
    border-radius: 13px;
    cursor: pointer;
    font: 800 var(--kh-size-body)/1.35 var(--kh-family-body, sans-serif);
    overflow-wrap: anywhere;
    color: var(--kh-palette-pine);
    transition: background-color 0.2s;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  summary::after {
    content: '';
    width: 10px;
    height: 10px;
    flex: none;
    margin: 0 5px 4px;
    border: solid var(--kh-text-accent);
    border-width: 0 2px 2px 0;
    transform: rotate(45deg);
  }
  details[open] > summary::after {
    transform: translateY(4px) rotate(225deg);
  }
  details[open] > summary,
  summary:focus-visible {
    background: var(--kh-palette-mist);
  }
  @media (hover: hover) {
    summary:hover {
      background: var(--kh-palette-mist);
    }
  }
  @media (prefers-reduced-motion: no-preference) {
    summary::after {
      transition: transform 0.24s ease;
    }
  }
</style>
