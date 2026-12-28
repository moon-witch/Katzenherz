<script lang="ts">
  import { messages, type Locale } from '$lib/i18n'
  import { supportFlow } from '$lib/supportFlow'
  import { mediaURL, placeholderIcon } from '$lib/profile'
  let {
    cat,
    locale,
  }: {
    cat: {
      id: string
      name: string | null
      photo: string | null
      alt: string | null
      language: string
    }
    locale: Locale
  } = $props()
</script>

<figure data-sponsor-portrait={cat.id}>
  <img
    src={cat.photo ? mediaURL(cat.photo, false, 480) : placeholderIcon}
    width="480"
    height="480"
    lang={cat.language}
    alt={cat.alt ?? ''}
  />
  <figcaption>{supportFlow[locale].greeting(cat.name || messages[locale].colony)}</figcaption>
</figure>

<style>
  figure {
    margin: 0 auto 1.2rem;
    display: grid;
    justify-items: center;
    gap: 1.35rem;
    max-width: 380px;
  }
  img {
    display: block;
    width: min(92%, 310px);
    height: auto;
    aspect-ratio: 1;
    object-fit: cover;
    border-radius: 12px;
    border: 7px solid var(--kh-surface-photo);
    box-shadow: var(--kh-shadow-print);
    transform: rotate(-2deg);
  }
  figcaption {
    font: 600 var(--kh-size-caption)/1.12 var(--kh-family-hand);
    text-align: center;
    text-wrap: balance;
    color: var(--kh-text-accent);
    overflow-wrap: anywhere;
  }
  figcaption:lang(el) {
    font-family: inherit;
    font-size: var(--kh-size-heading);
  }
  @media (max-width: 760px) {
    figure {
      grid-template-columns: 31% minmax(0, 1fr);
      align-items: center;
      gap: 16px;
      margin: 0 auto;
    }
    img {
      width: 100%;
      border-width: 4px;
    }
    figcaption {
      font-size: var(--kh-size-caption);
    }
  }
</style>
