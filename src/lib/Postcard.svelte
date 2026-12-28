<script lang="ts" module>
  const de = {
    cali: 'Cali auf Kreta',
    amber: 'Amber',
    pirate: 'Pirate',
    team: 'Zusammen auf Kreta',
    chania: 'Chania auf Kreta',
    peristeri: 'Peristeri bei Athen',
    onkel: 'Onkel auf Kreta',
    dora: 'Bei Dora in Athen',
  }
  export type Scene = keyof typeof de
  const labels = {
    de,
    'de-CH': de,
    en: {
      cali: 'Cali in Crete',
      amber: 'Amber',
      pirate: 'Pirate',
      team: 'Together in Crete',
      chania: 'Chania, Crete',
      peristeri: 'Peristeri, near Athens',
      onkel: 'Onkel in Crete',
      dora: 'With Dora in Athens',
    },
    el: {
      cali: 'Cali στην Κρήτη',
      amber: 'Amber',
      pirate: 'Pirate',
      team: 'Μαζί στην Κρήτη',
      chania: 'Χανιά, Κρήτη',
      peristeri: 'Περιστέρι, Αττική',
      onkel: 'Onkel στην Κρήτη',
      dora: 'Με τη Ντόρα στην Αθήνα',
    },
  }
</script>

<script lang="ts">
  import { page } from '$app/state'
  import { placeName } from './places'
  import Stamp from './Stamp.svelte'
  import Icon from './Icon.svelte'
  let {
    scene,
    variant = 'print',
    caption,
    src,
    alt = '',
    city,
    language,
  }: {
    scene?: Scene
    variant?: 'print' | 'tile' | 'collage' | 'poster'
    caption?: string
    src?: string
    alt?: string
    city?: string
    language?: string
  } = $props()
  let url = $derived(src ?? (scene ? '/photos/' + scene + '.webp' : undefined))
  let failed = $state<string>()
  const locale = $derived(page.data.locale ?? 'de')
  let place = $derived(
    city ?? (scene === 'peristeri' || scene === 'dora' || scene === 'pirate' ? 'Athen' : 'Kreta'),
  )
</script>

<figure lang={language} class={variant}>
  {#if url && failed !== url}<img {alt} src={url} onerror={() => (failed = url)} />{:else}<span
      class="blank"
      aria-hidden="true"><Icon name="paw" size={40} /></span
    >{/if}
  {#if variant !== 'tile'}<figcaption lang={caption ? undefined : locale}>
      {caption ?? (scene && url && failed !== url ? labels[locale][scene] : 'KatzenHerz')}
      <span><Icon name="heart" /></span>
    </figcaption>
    {#if variant !== 'collage' && place}<Stamp city={placeName(place, locale)} />{/if}{/if}
</figure>

<style>
  figure {
    margin: 0;
    position: relative;
    min-width: 0;
  }
  figure:not(.tile) {
    background: var(--kh-surface-photo);
    box-shadow: var(--kh-shadow-print);
    border-radius: var(--kh-radius-print);
    padding: 10px 10px 0;
    transform: rotate(var(--kh-photo-tilt));
  }
  figure.print {
    width: 93%;
    margin: 16px auto 34px;
  }
  img,
  .blank {
    display: block;
    width: 100%;
    aspect-ratio: var(--kh-photo-poster);
    object-fit: cover;
    object-position: 50% 34%;
  }
  .blank {
    display: grid;
    place-items: center;
    background: var(--kh-surface-private);
    color: var(--kh-text-secondary);
  }
  .tile :is(img, .blank) {
    aspect-ratio: 1.35;
    object-position: center;
  }
  figure.collage {
    height: 100%;
    transform: none;
  }
  .collage :is(img, .blank) {
    height: 85%;
    aspect-ratio: auto;
    object-position: center;
  }
  figcaption {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    font: 600 var(--kh-size-caption)/1 var(--kh-family-hand);
    padding: 14px;
    text-align: center;
  }
  figcaption span {
    color: var(--kh-text-accent);
    display: flex;
  }
  .collage figcaption {
    min-height: 15%;
    padding: 0;
  }
  @media (max-width: 980px) {
    figure.collage {
      padding: 6px 6px 0;
    }
    .collage figcaption {
      font-size: var(--kh-size-heading);
    }
  }
  @media (max-width: 760px) {
    .print :is(img, .blank),
    .poster :is(img, .blank) {
      aspect-ratio: 1.65;
    }
    figure.poster {
      width: 94%;
      margin: 0 auto 6px;
    }
    figcaption {
      padding: 9px;
      font-size: var(--kh-size-heading);
    }
    .collage figcaption {
      font-size: clamp(16px, 5vw, 22px);
      gap: 3px;
    }
    figcaption :global(svg) {
      width: 16px;
    }
  }
</style>
