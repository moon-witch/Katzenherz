<script lang="ts">
  import { afterNavigate } from '$app/navigation'
  import type { Snippet } from 'svelte'
  import Icon from '$lib/Icon.svelte'
  let {
    title,
    links,
    current,
    children,
    editor = false,
  }: {
    title: string
    links: string[][]
    current: string
    children: Snippet
    editor?: boolean
  } = $props()
  let dialog: HTMLDialogElement
  afterNavigate(() => dialog?.close())
</script>

{#snippet destinations()}
  <nav aria-label={title}>
    {#each links as [path, label] (path)}<a
        href={path}
        aria-current={path === current ? 'page' : undefined}>{label}</a
      >{/each}
  </nav>
{/snippet}
<div class={['area', { editor }]}>
  <aside><strong>{title}</strong>{@render destinations()}</aside>
  <div class="content">
    <button
      class="mobile"
      aria-haspopup="dialog"
      onclick={(event) => {
        // WebKit does not focus buttons on pointer activation.
        event.currentTarget.focus()
        dialog.showModal()
      }}><Icon name="menu" /> {title}</button
    >
    <dialog bind:this={dialog} aria-label={title}>
      <button class="close" aria-label={title + ' ×'} onclick={() => dialog.close()}>×</button
      >{@render destinations()}
    </dialog>
    {@render children()}
  </div>
</div>

<style>
  .area {
    display: grid;
    grid-template-columns: var(--kh-layout-rail) minmax(0, 1fr);
    gap: 5%;
  }
  .content {
    min-width: 0;
  }
  .editor .content {
    max-width: var(--kh-layout-editor);
  }
  aside {
    border-right: 1px solid var(--kh-border-divider);
    padding-right: 20px;
  }
  strong {
    font-size: var(--kh-size-heading);
    letter-spacing: -0.03em;
  }
  nav {
    display: grid;
    gap: 2px;
    margin-top: 16px;
  }
  aside nav {
    position: sticky;
    top: 16px;
    max-height: calc(100dvh - 32px);
    overflow: auto;
  }
  nav a {
    padding: 8px 14px;
    border-radius: 14px;
  }
  nav a:focus-visible {
    outline-offset: -3px;
  }
  nav [aria-current] {
    background: var(--kh-surface-highlight);
    color: var(--kh-text-accent);
  }
  .mobile,
  .close {
    width: auto;
    min-height: 44px;
    background: transparent;
    color: var(--kh-text-accent);
    padding: 0 6px;
    gap: 8px;
    align-items: center;
    margin-bottom: 14px;
  }
  .mobile {
    display: none;
  }
  .close {
    float: right;
    min-width: 44px;
    font-size: var(--kh-size-entry);
  }
  dialog {
    border: none;
    border-radius: 26px;
    padding: 12px;
    width: min(94%, 470px);
    max-height: 92dvh;
    color: inherit;
  }
  dialog::backdrop {
    background: var(--kh-surface-backdrop);
  }
  .area :global(.finance) {
    margin: 0;
    max-width: none;
  }
  .area :global(.finance > a:first-child) {
    font-size: var(--kh-size-label);
  }
  .area :global(.split) {
    gap: 26px;
  }
  @media (min-width: 761px) {
    .area :global(h1) {
      font-size: var(--kh-size-account);
    }
  }
  @media (max-width: 1020px) {
    .area {
      display: block;
    }
    aside {
      display: none;
    }
    .mobile {
      display: inline-flex;
    }
  }
  @media print {
    aside,
    .mobile {
      display: none;
    }
    .area {
      display: block;
    }
  }
</style>
