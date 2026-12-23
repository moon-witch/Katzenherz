<script lang="ts">
  import { localStory, type Story } from './story'
  import { messages, type Locale } from './i18n'
  import type { Highlight } from './server/routine'
  import { mediaURL } from './profile'
  import Icon from './Icon.svelte'
  import Postcard from './Postcard.svelte'

  let {
    home,
    locale,
  }: {
    home: { story: Story | null; highlights: Record<'chania' | 'peristeri', Highlight | null> }
    locale: Locale
  } = $props()
  const regions = ['chania', 'peristeri'] as const
  const picks = $derived(
    regions.map((region) => ({ region, cat: home.highlights[region] })).filter(({ cat }) => cat),
  )
  const copy = $derived(home.story && localStory(home.story, locale))
</script>

{#if home.story || picks.length}
  <section class="highlights">
    <div class={['picks', { trio: home.story && picks.length === 2 }]}>
      {#if home.story && copy}
        <a class="report" href={'/' + locale + '/aktuelles/' + home.story.entry}>
          {#if home.story.image}
            <Postcard
              language={copy.language}
              alt={copy.alt}
              caption={copy.caption || home.story.content.location}
              city=""
              src={'/api/stories/' + home.story.version + '?w=480'}
            />
          {/if}
          {#if copy.language !== locale}<small>{messages[locale].fallback}</small>{/if}
          <h3 lang={copy.language}>{copy.title}<Icon name="arrow" /></h3>
        </a>
      {/if}
      {#each picks as { region, cat } (region)}
        {#if cat}
          <a class="cat" href={'/' + locale + '/katzen/' + cat.id}>
            <Postcard
              language="de"
              alt={cat.alt}
              caption={region === 'chania' ? 'Chania' : 'Peristeri'}
              city=""
              src={mediaURL(cat.version, false, 480)}
            />
            <h3>{cat.name}<Icon name="arrow" /></h3>
          </a>
        {/if}{/each}
    </div>
  </section>
{/if}

<style>
  .highlights {
    container-type: inline-size;
    min-width: 0;
    margin-top: 32px;
  }
  .picks {
    display: grid;
    grid-auto-columns: minmax(0, 1fr);
    grid-auto-flow: column;
    gap: clamp(16px, 3cqi, 40px);
    align-items: start;
  }
  a {
    display: block;
    min-width: 0;
    width: 100%;
    max-width: 480px;
    justify-self: center;
    overflow-wrap: anywhere;
  }
  a:hover {
    text-decoration: none;
  }
  h3 {
    margin: 0;
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
    font: 400 clamp(22px, 2.4cqi, 30px)/1.16 var(--kh-family-display);
    letter-spacing: -0.04em;
  }
  h3 :global(svg) {
    color: var(--kh-text-accent);
  }
  a:hover h3,
  a:focus-visible h3 {
    text-decoration: underline;
  }
  @container (680px < width < 1000px) {
    .trio :global(figcaption) {
      font-size: clamp(20px, 2.85cqi, 28px);
      padding-inline: 0;
      gap: 4px;
    }
  }
  @container (max-width:680px) {
    .picks {
      grid-auto-flow: row;
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .trio .report,
    a:only-child {
      grid-column: 1/-1;
    }
    .picks:has(.report):not(.trio) {
      grid-template-columns: minmax(0, 1fr);
    }
    .picks .cat:not(:only-child) :global(figure.print) {
      padding: 6px 6px 0;
      margin-bottom: 18px;
    }
    .picks .cat:not(:only-child) :global(figure.print img) {
      aspect-ratio: 1.12;
    }
    .picks .cat:not(:only-child) :global(figcaption) {
      padding: 9px 0;
      font-size: 21px;
    }
  }
  @container (max-width:320px) {
    .picks {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
