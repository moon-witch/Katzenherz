<script lang="ts">
  import { gifts } from '$lib/gifts'
  import { messages } from '$lib/i18n'
  import { giving } from '$lib/giving'
  let { data, children } = $props()
  let t = $derived(giving[data.locale]),
    m = $derived(messages[data.locale]),
    base = $derived('/' + data.locale + '/mein-bereich')
  let links = $derived([
    ['', m.login],
    ['/patenschaften', t.plans],
    ['/favoriten', m.saved],
    ['/geschenke', gifts[data.locale].mine],
    ['/zahlungen', t.billing],
    ['/benachrichtigungen', t.preferences],
  ])
</script>

{#if data.path === '/mein-bereich' || data.path.endsWith('/favoriten')}
  {@render children()}
{:else}
  <div class="account">
    <aside aria-label={m.login}>
      {#each links as item (item[0])}
        <a
          href={base + item[0]}
          aria-current={data.path === '/mein-bereich' + item[0] ? 'page' : undefined}>{item[1]}</a
        >
      {/each}
    </aside>
    <div>{@render children()}</div>
  </div>
{/if}

<style>
  aside {
    display: none;
  }
  @media (min-width: 960px) {
    .account {
      display: grid;
      grid-template-columns: 220px minmax(0, 1fr);
      gap: 4%;
    }
    aside {
      display: flex;
      flex-direction: column;
      border-right: 1px solid var(--kh-palette-cream);
      padding-right: 20px;
      gap: 8px;
    }
    aside a {
      padding: 8px 12px;
      font-size: 1rem;
      border-radius: 12px;
    }
    aside a:first-child {
      font-size: 1.25rem;
    }
    [aria-current] {
      background: #f8e6e2;
      color: var(--kh-palette-rose);
    }
    .account :global(.finance) {
      margin: 0;
      max-width: 920px;
    }
    .account :global(.finance > a:first-child) {
      display: none;
    }
  }
</style>
