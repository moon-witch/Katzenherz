<script lang="ts">
  import { localStory, type Story } from './story'
  import { impact } from './impact'
  import { messages, type Locale } from './i18n'
  import { when } from './giving'
  let {
    item,
    locale,
    preview = false,
    card = false,
  }: { item: Story; locale: Locale; preview?: boolean; card?: boolean } = $props()
  let copy = $derived(localStory(item, locale))
  let url = $derived('/' + locale + '/aktuelles')
</script>

<div class={{ card, hero: !card, split: !card && item.image }}>
  {#if item.image}
    <figure lang={copy.language}>
      <img
        src={'/api/stories/' +
          item.version +
          '?w=' +
          (card ? 480 : 1200) +
          (preview ? '&preview=1' : '')}
        alt={copy.alt}
      />
      {#if copy.caption}<figcaption>{copy.caption}</figcaption>{/if}
    </figure>
  {/if}
  <div>
    {#if copy.language !== locale}<small>{messages[locale].fallback}</small>{/if}
    {#if card}<h3 lang={copy.language}>{copy.title}</h3>
      <a href={url + '/' + item.entry}>{impact[locale].read} →</a>
    {:else}
      <h1 lang={copy.language}>{copy.title}</h1>
      <p>
        {item.published ? when(locale, item.published) : 'Vorschau'} · {item.content.location} · {item
          .content.byline}
      </p>
      <a href={url}>{impact[locale].news} →</a>
    {/if}
  </div>
</div>
{#if !card}
  <div class="body">
    <p lang={copy.language}>{copy.story}</p>
    <small
      >{locale === 'el' ? 'Πηγή' : locale === 'en' ? 'Source' : 'Quelle'} · {item.content
        .source}</small
    >
  </div>
{/if}

<style>
  .hero {
    background: var(--kh-palette-cream);
    border-radius: 24px;
    padding: clamp(20px, 4vw, 60px);
    align-items: center;
  }
  .hero > div {
    min-width: 0;
    max-width: 100%;
  }
  figure {
    margin: 8px;
    transform: rotate(-3deg);
    padding: 12px;
    background: white;
    box-shadow: 0 6px 20px #4524081a;
    max-width: 96%;
    min-width: 0;
  }
  img {
    display: block;
    width: 100%;
    aspect-ratio: 1.55;
    object-fit: cover;
  }
  figcaption {
    font:
      700 1.65rem Caveat,
      cursive;
    text-align: center;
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
  a {
    color: var(--kh-palette-rose);
  }
  .body {
    max-width: 680px;
    margin: 2rem auto;
    white-space: pre-wrap;
    line-height: 1.75;
  }
  @media (max-width: 760px) {
    figure {
      width: 94%;
    }
    .hero {
      align-items: stretch;
    }
  }
</style>
