<script lang="ts">
  import { routePrefix } from '$lib/routePrefix'
  import { archive } from '$lib/search'
  import { page } from '$app/state'
  import { searchValues } from '$lib/navigation/browse'
  import Postcard from '$lib/Postcard.svelte'
  import { archiveText, localStory, type Story } from '$lib/editorial/story'
  import { impact } from '$lib/impact'
  import { messages, type Locale } from '$lib/i18n'
  import { when } from '$lib/giving'
  let {
    item,
    locale,
    preview = false,
    card = false,
  }: { item: Story; locale: Locale; preview?: boolean; card?: boolean } = $props()
  let copy = $derived(localStory(item, locale))
  let archived = $derived(archive(item.content.source))
  let url = $derived(routePrefix() + '/aktuelles')
</script>

<div class={{ card, hero: !card, split: !card && item.image }}>
  {#if item.image}
    <Postcard
      variant={card ? 'print' : 'poster'}
      language={copy.language}
      alt={copy.alt}
      caption={copy.caption || item.content.location}
      city=""
      src={'/api/stories/' +
        item.version +
        '?w=' +
        (card ? 480 : 1200) +
        (preview ? '&preview=1' : '')}
    />
  {/if}
  <div>
    {#if copy.language !== locale}<small>{messages[locale].fallback}</small>{/if}
    {#if card}<h3 lang={copy.language}>{copy.title}</h3>
      <a href={url + '/' + item.entry}>{impact[locale].read}</a>
    {:else}
      <h1 lang={copy.language}>{copy.title}</h1>
      <p>
        {archived
          ? archiveText(locale)[0] +
            (item.content.source === 'https://www.katzenherz.ch/blog/pirate'
              ? ' · ' + when(locale, '2025-10-21')
              : '')
          : item.published
            ? when(locale, item.published)
            : 'Vorschau'} · {item.content.location} · {item.content.byline}
      </p>
    {/if}
  </div>
</div>
{#if !card}
  <div class="body">
    <p lang={copy.language}>{copy.story}</p>
    {#if item.content.source}<small
        >{locale === 'el' ? 'Πηγή' : locale === 'en' ? 'Source' : 'Quelle'} ·
        {#if /^https:\/\/www\.katzenherz\.ch\//.test(item.content.source)}
          <a href={item.content.source.split('#')[0]} rel="noreferrer"
            >KatzenHerz · {item.content.location}</a
          >
        {:else}{item.content.source}{/if}</small
      >{/if}

    <p>
      <a
        class="action"
        href={url +
          (searchValues(page.url.searchParams).page
            ? '?page=' + searchValues(page.url.searchParams).page
            : '')}>{impact[locale].news}</a
      >
    </p>
  </div>
{/if}

<style>
  .hero {
    background: var(--kh-palette-cream);
    border-radius: 24px;
    padding: 5% 6%;
    gap: 8%;
    text-wrap: balance;
    align-items: center;
  }
  .hero > div {
    min-width: 0;
    max-width: 100%;
  }
  .card {
    margin: 1rem 0;
  }
  h3 {
    font:
      400 1.7rem Georgia,
      serif;
    margin: 1.5rem 0 0;
  }
  a:not(.action) {
    text-decoration: underline;
    color: var(--kh-palette-rose);
  }
  .body {
    overflow-wrap: anywhere;
    max-width: 680px;
    margin: 2rem auto 0;
    white-space: pre-wrap;
    line-height: 1.75;
  }
  @media (max-width: 760px) {
    .hero {
      padding: 8% 6% 5%;
      gap: 24px;
      align-items: stretch;
    }
  }
</style>
