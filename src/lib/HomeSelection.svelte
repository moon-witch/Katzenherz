<script lang="ts">
  import { placeName } from '$lib/places'
  import { routePrefix } from '$lib/routePrefix'
  import { localStory, type Story } from './editorial/story'
  import { messages, type Locale } from './i18n'
  import type { Highlight } from './server/kai/routine'
  import { mediaURL } from './profile'
  import Icon from './Icon.svelte'
  import Postcard from './Postcard.svelte'

  let {
    home,
    locale,
  }: {
    home: { stories: Story[]; highlights: Record<'chania' | 'peristeri', Highlight | null> }
    locale: Locale
  } = $props()
  const headings = {
    de: 'Im Mittelpunkt',
    'de-CH': 'Im Mittelpunkt',
    en: 'In the spotlight',
    el: 'Στο προσκήνιο',
  }
  const regions = ['chania', 'peristeri'] as const
  const picks = $derived(
    regions.map((region) => ({ region, cat: home.highlights[region] })).filter(({ cat }) => cat),
  )
  const reports = $derived(
    home.stories.map((story) => ({ story, copy: localStory(story, locale) })),
  )
  const count = $derived(home.stories.length + picks.length)
</script>

{#if count}
  <section class="highlights" aria-labelledby="spotlight-title">
    <h2 id="spotlight-title"><span><Icon name="heart" size={24} />{headings[locale]}</span></h2>
    <div class={['picks', { trio: count === 3, many: count > 3 }]}>
      {#each reports as { story, copy } (story.version)}
        <a class="report" href={routePrefix() + '/aktuelles/' + story.entry}>
          {#if story.image}
            <Postcard
              language={copy.language}
              alt={copy.alt}
              caption={copy.caption || placeName(story.content.location, locale)}
              city=""
              src={'/api/stories/' + story.version + '?w=480'}
            />
          {/if}
          {#if copy.language !== locale}<small>{messages[locale].fallback}</small>{/if}
          <h3 lang={copy.language}><Icon name="arrow" />{copy.title}</h3>
        </a>
      {/each}
      {#each picks as { region, cat } (region)}
        {#if cat}
          <a class="cat" href={routePrefix() + '/katzen/' + cat.id}>
            <Postcard
              language={cat.language ?? 'de'}
              alt={cat.alt}
              caption={placeName(region === 'chania' ? 'Chania' : 'Peristeri', locale)}
              city=""
              src={mediaURL(cat.version, false, 480)}
            />
            <h3><Icon name="arrow" />{cat.name}</h3>
          </a>
        {/if}{/each}
    </div>
  </section>
{/if}

<style>
  .highlights {
    container-type: inline-size;
    min-width: 0;
    margin-top: 28px;
  }
  h2 {
    display: flex;
    align-items: center;
    gap: 4%;
    color: var(--kh-text-accent);
    margin: 0 0 clamp(10px, 2cqi, 24px);
    text-align: center;
    font: 600 var(--kh-size-section)/1.1 var(--kh-family-hand);
    letter-spacing: normal;
  }
  h2::before,
  h2::after {
    content: '';
    flex: 1;
    border-top: 1px solid var(--kh-palette-blush);
  }
  h2 span {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  h2 :global(svg) {
    flex: none;
    transform: rotate(-12deg);
  }
  .cat:last-child {
    --kh-photo-tilt: 2deg;
  }
  .trio .cat:nth-child(2) {
    --kh-photo-tilt: 0.6deg;
  }
  a {
    color: var(--kh-text-primary);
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
    display: flow-root;
    font: 400 var(--kh-size-card)/1.16 var(--kh-family-display);
    letter-spacing: -0.04em;
  }
  h3 :global(svg) {
    float: right;
    margin-left: 8px;
    color: var(--kh-text-accent);
  }
  a:hover h3,
  a:focus-visible h3 {
    text-decoration: underline;
  }
  @container (width > 640px) {
    .many {
      grid-auto-flow: row;
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .many:has(a:nth-child(5)) {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }
  @container (640px < width < 1000px) {
    .trio :global(figcaption) {
      font-size: var(--kh-size-caption);
      padding-inline: 0;
      gap: 4px;
    }
  }
  @container (max-width:640px) {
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
      font-size: var(--kh-size-heading);
    }
  }
  @container (max-width:290px) {
    .picks {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
