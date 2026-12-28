<script lang="ts">
  import Icon from '$lib/Icon.svelte'
  import type { Snippet } from 'svelte'
  let { children }: { children: Snippet } = $props()
  let above = $state(false),
    below = $state(false)
  function observe(node: HTMLElement) {
    function measure() {
      above = node.scrollTop > 1
      below = node.scrollTop + node.clientHeight < node.scrollHeight - 1
    }
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    observer.observe(node.firstElementChild!)
    node.addEventListener('scroll', measure, { passive: true })
    return () => {
      observer.disconnect()
      node.removeEventListener('scroll', measure)
    }
  }
</script>

<div class="stack">
  <span aria-hidden="true" class={{ visible: above }}><Icon name="up" size={16} /></span>
  <div class="threads" {@attach observe}><div>{@render children()}</div></div>
  <span aria-hidden="true" class={{ visible: below }}><Icon name="up" size={16} /></span>
</div>

<style>
  .stack {
    position: relative;
  }
  .threads {
    max-height: 22.5rem;
    overflow: auto;
    overscroll-behavior: contain;
  }
  .threads :global(a.member-link) {
    height: 4.5rem;
  }
  .threads :global(a span) {
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .threads :global(.unread) {
    background: var(--kh-surface-private);
    font-weight: 800;
  }
  .stack > span {
    display: grid;
    place-items: center;
    position: absolute;
    left: calc(50% - 13px);
    width: 26px;
    height: 26px;
    top: -11px;
    pointer-events: none;
    z-index: 1;
    border-radius: 50%;
    box-shadow: var(--kh-shadow-print);
    background: white;
    color: var(--kh-text-accent);
    opacity: 0;
    transition: opacity 0.25s;
  }
  .stack > span:last-child {
    top: auto;
    bottom: -11px;
    rotate: 180deg;
  }
  .stack > span.visible {
    opacity: 1;
  }
</style>
