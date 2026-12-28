<script lang="ts">
  import type { Campaign } from '$lib/server/content/campaigns'
  import type { Locale } from '$lib/i18n'
  import { appeal } from '$lib/journey'
  import Icon from '$lib/Icon.svelte'
  let { campaign, locale }: { campaign: Campaign; locale: Locale } = $props()
  const item = $derived(appeal(campaign, locale))
  const story = $derived(item.story || campaign.story)
</script>

{#if story}
  <section class="campaign-story" lang={item.story ? item.lang : 'de'}>
    <Icon name="heart" size={24} />
    <h2>
      {item.story && locale === 'en'
        ? 'Behind the campaign'
        : item.story && locale === 'el'
          ? 'Η ιστορία της δράσης'
          : 'Die Geschichte hinter der Aktion'}
    </h2>
    {#each story.split(/\r?\n\s*\r?\n/) as paragraph, index (index)}
      <p>{paragraph}</p>
    {/each}
  </section>
{/if}

<style>
  .campaign-story {
    margin: clamp(36px, 6vw, 72px) auto;
    max-width: 66ch;
    font-size: clamp(1.05rem, 1.5vw, 1.2rem);
    line-height: 1.75;
    overflow-wrap: anywhere;
  }
  .campaign-story :global(svg) {
    color: var(--kh-text-accent);
  }
  h2 {
    margin: 8px 0 24px;
    text-wrap: balance;
  }
  p {
    white-space: pre-line;
    margin: 0 0 1.15em;
  }
</style>
