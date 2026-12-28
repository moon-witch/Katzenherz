<script lang="ts">
  import '$lib/motion/fold.css'
  import { appeal, journey } from '$lib/journey'
  import { supportFlow } from '$lib/supportFlow'
  import { messages, type Locale } from '$lib/i18n'
  import type { Campaign } from '$lib/server/content/campaigns'
  import Summary from './Campaign.svelte'
  import Icon from '$lib/Icon.svelte'
  let {
    locale,
    campaigns,
    choice = $bindable(),
  }: { locale: Locale; campaigns: Campaign[]; choice: string } = $props()
  const t = $derived(supportFlow[locale])
  const selected = $derived(campaigns.find((c) => c.id === choice))
  let previous = $state('')
  const preview = $derived(selected ?? campaigns.find((c) => c.id === previous) ?? campaigns[0])
  function general() {
    if (selected) previous = selected.id
    choice = ''
  }
</script>

<div class="causes">
  {#if choice && !selected}<p role="alert">{journey[locale].failed}</p>
  {:else if preview}
    <div class={{ campaign: true, active: !!selected }}>
      <button
        type="button"
        class="cause"
        aria-pressed={!!selected}
        aria-expanded={!!selected}
        onclick={() => {
          if (!selected) choice = preview.id
        }}
      >
        <Icon name="heart" size={22} />
        {#if selected}<span>{t.selected}</span>{:else}<span lang={appeal(preview, locale).lang}
            >{appeal(preview, locale).title}</span
          >{/if}
        <i aria-hidden="true">{selected ? '✓' : ''}</i>
      </button>
      <div class={{ fold: true, expanded: !!selected }} inert={!selected}>
        <div>
          {#key preview.id}
            <div class="summary" aria-live="polite">
              <Summary campaign={preview} {locale} summaryOnly />
            </div>
          {/key}
        </div>
      </div>
    </div>
  {/if}
  {#if campaigns.length > 1}
    <label
      >{t.others}
      <select bind:value={choice}>
        <option value="" disabled>{journey[locale].target}</option>
        {#each campaigns.map((c) => ({ ...appeal(c, locale), id: c.id })) as item (item.id)}
          <option value={item.id} lang={item.lang}
            >{item.demo ? journey[locale].demo + ' · ' : ''}{item.title}{item.lang !== locale
              ? ' · ' + messages[locale].fallback
              : ''}</option
          >
        {/each}
      </select>
    </label>
  {/if}
  <button type="button" class="cause general" aria-pressed={choice === ''} onclick={general}>
    <Icon name="bowl" size={25} /><span><b>{t.general}</b><small>{t.flexible}</small></span><i
      aria-hidden="true">{choice ? '' : '✓'}</i
    ></button
  >
</div>

<style>
  .causes {
    display: grid;
    gap: 14px;
    min-width: 0;
    margin-bottom: 1.35rem;
  }
  .campaign {
    border: 2px solid #48564245;
    border-radius: 20px;
    background: var(--kh-palette-print);
    min-width: 0;
  }
  .campaign.active {
    border-color: var(--kh-text-accent);
    background: var(--kh-palette-cream);
  }
  .campaign button.cause {
    border: none;
    background: transparent;
  }
  .campaign.active button.cause {
    color: var(--kh-text-accent);
  }
  button[aria-pressed='true'] i {
    background: var(--kh-text-accent);
    color: white;
  }
  .summary {
    padding: 0 18px 18px;
    overflow-wrap: anywhere;
    display: flow-root;
  }
  .summary :global(.meter) {
    margin: 0;
  }
  .summary :global(h2 a) {
    display: block;
    font-weight: inherit;
  }
  .summary :global(.meter > img) {
    float: right;
    width: 29%;
    height: auto;
    aspect-ratio: 1;
    object-fit: cover;
    rotate: 3deg;
    border: 5px solid var(--kh-palette-print);
    margin: 0 0 15px 20px;
    box-shadow: 0 3px 14px #49301515;
  }
  .summary :global(.numbers) {
    clear: both;
    padding-top: 6px;
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 8px;
  }
  .summary :global(h2) {
    font-size: var(--kh-size-compact-section);
    margin: 0.15rem 0;
  }
  .summary :global(progress) {
    width: 100%;
    accent-color: var(--kh-text-accent);
  }
  label,
  select {
    min-width: 0;
    max-width: 100%;
    width: 100%;
  }
  button.cause {
    display: flex;
    align-items: center;
    text-align: left;
    gap: 14px;
    white-space: normal;
    justify-content: flex-start;
    background: var(--kh-palette-print);
    border: 1px solid #48564245;
    color: inherit;
    padding: 15px 18px;
    border-radius: 18px;
    width: 100%;
    overflow-wrap: anywhere;
  }
  button.cause:hover,
  button.cause[aria-pressed='true'] {
    background: var(--kh-palette-mist);
    border-color: var(--kh-text-accent);
  }
  small {
    display: block;
    font-weight: 400;
    line-height: 1.5;
    margin-top: 3px;
  }
  i {
    border-radius: 50%;
    border: 1px solid currentColor;
    width: 22px;
    height: 22px;
    display: grid;
    place-items: center;
    flex: none;
    margin-left: auto;
    font-style: normal;
  }
  .cause :global(svg) {
    flex: none;
  }
</style>
