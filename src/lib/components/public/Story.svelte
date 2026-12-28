<script lang="ts">
  import { routePrefix } from '$lib/routePrefix'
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
  let archived = $derived(item.archived)
  let url = $derived(routePrefix() + '/aktuelles')
</script>

{#snippet picture()}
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
{/snippet}
<div class={{ card, feature: !card, illustrated: !card && item.image }}>
  {#if !card && !preview}
    <a
      class="back"
      href={url +
        (searchValues(page.url.searchParams).page
          ? '?page=' + searchValues(page.url.searchParams).page
          : '')}>← {impact[locale].news}</a
    >
  {/if}
  {#if card}{@render picture()}{/if}
  <div class={{ heading: !card }}>
    {#if copy.language !== locale}<small>{messages[locale].fallback}</small>{/if}
    {#if card}<h3 lang={copy.language}>{copy.title}</h3>
      <a href={url + '/' + item.entry}>{impact[locale].read}</a>
    {:else}
      <h1 lang={copy.language}>{copy.title}</h1>
      <p>
        {archived
          ? archiveText(locale)[0] + (item.original ? ' · ' + when(locale, item.original) : '')
          : item.published
            ? when(locale, item.published)
            : 'Vorschau'} · {item.content.location} · {item.content.byline}
      </p>
    {/if}
  </div>
  {#if !card}
    <div class="body">
      {#if item.image}<div class="story-photo">{@render picture()}</div>{/if}
      <p lang={copy.language}>{copy.story}</p>
      {#if item.content.source}<small
          >{locale === 'el' ? 'Πηγή' : locale === 'en' ? 'Source' : 'Quelle'} ·
          {#if /^https:\/\/www\.katzenherz\.ch\//.test(item.content.source)}
            <a href={item.content.source.split('#')[0]} target="_blank" rel="noopener noreferrer"
              >KatzenHerz · {item.content.location}</a
            >
          {:else}{item.content.source}{/if}</small
        >{/if}
    </div>
  {/if}
</div>

<style>
  .feature {
    container-type: inline-size;
    overflow-wrap: anywhere;
    max-width: 1020px;
    margin: auto;
  }
  .back {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    margin-bottom: 12px;
    font-weight: 750;
    color: var(--kh-text-accent);
  }
  .back:hover {
    text-decoration: underline;
  }
  .heading {
    background: var(--kh-palette-cream);
    border-radius: 26px;
    padding: clamp(24px, 5cqw, 52px) 6%;
    text-wrap: balance;
  }
  h1 {
    margin: 0;
    font-size: clamp(2rem, 6.1cqw, 4rem);
    line-height: 1.07;
  }
  .heading p {
    margin: 16px 0 0;
    color: var(--kh-text-secondary);
    font-weight: 650;
  }
  .illustrated .heading {
    padding-bottom: calc(18cqw + 38px);
  }
  .body {
    display: flow-root;
    padding: 0 6%;
    font-size: clamp(1.05rem, 2cqw, 1.22rem);
    line-height: 1.78;
  }
  .body p {
    margin: clamp(22px, 3.3cqw, 38px) 0;
    white-space: pre-wrap;
  }
  .story-photo {
    float: left;
    width: 36cqw;
    margin: -18cqw 5cqw 26px 0;
  }
  .story-photo :global(figure.poster) {
    width: 100%;
    margin: 0;
  }
  .story-photo :global(figure.poster img),
  .story-photo :global(figure.poster .blank) {
    aspect-ratio: 1;
  }
  .body small {
    display: block;
    clear: both;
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
  a:not(.back) {
    text-decoration: underline;
    color: var(--kh-palette-rose);
  }
  @container (max-width: 620px) {
    .illustrated .heading {
      padding-bottom: calc(34cqw + 34px);
    }
    .story-photo {
      float: none;
      width: 68cqw;
      margin: -34cqw auto 32px;
    }
    .body {
      padding: 0 3%;
    }
  }
</style>
