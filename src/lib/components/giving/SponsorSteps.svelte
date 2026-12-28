<script lang="ts">
  import { supportFlow } from '$lib/supportFlow'
  import { routePrefix } from '$lib/routePrefix'
  import type { Locale } from '$lib/i18n'
  let { locale, step, previous }: { locale: Locale; step: 1 | 2 | 3; previous?: string } = $props()
</script>

<ol class="steps">
  {#each supportFlow[locale].steps as label, i (label)}
    <li aria-current={i + 1 === step ? 'step' : undefined} class={{ done: i + 1 < step }}>
      {#snippet marker()}<b>{i + 1 < step ? '✓' : i + 1}</b>{label}{/snippet}
      {#if i + 1 < step}<a href={i === 0 ? routePrefix() + '/patenschaft' : previous}
          >{@render marker()}</a
        >{:else}{@render marker()}{/if}
    </li>
  {/each}
</ol>

<style>
  .steps {
    display: flex;
    align-items: flex-start;
    list-style: none;
    padding: 0;
    max-width: 640px;
    margin: 0 auto clamp(22px, 4vw, 48px);
    font-size: clamp(var(--kh-size-small), 2vw, var(--kh-size-body));
    font-weight: 650;
    text-align: center;
  }
  li {
    position: relative;
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  li + li:before {
    content: '';
    position: absolute;
    top: 17px;
    right: calc(50% + 24px);
    width: calc(100% - 48px);
    border-top: 2px dashed #cbd1c4;
  }
  b {
    display: grid;
    place-items: center;
    margin: 0 auto 6px;
    border-radius: 50%;
    width: 36px;
    height: 36px;
    background: var(--kh-palette-mist);
  }
  li[aria-current] {
    color: var(--kh-text-accent);
  }
  li[aria-current] b {
    background: var(--kh-text-accent);
    color: white;
    box-shadow: 0 0 0 5px var(--kh-palette-petal);
  }
  .done b {
    background: var(--kh-palette-petal);
  }
  a {
    display: block;
    color: inherit;
  }
</style>
