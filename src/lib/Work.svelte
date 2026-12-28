<script lang="ts">
  import { routePrefix } from '$lib/routePrefix'
  import { association } from './association'
  import { messages, type Locale } from './i18n'
  let {
    locale,
    revision,
    preview = false,
  }: {
    locale: Locale
    revision?: { fields: string[]; language: Locale }
    preview?: boolean
  } = $props()
  let t = $derived(association[locale])
  let fields = $derived(revision?.fields ?? t.arbeit)
  let language = $derived(revision?.language ?? locale)
  let split = $derived(fields[0].lastIndexOf(' '))
  let alt = $derived(
    locale === 'en'
      ? ['Ginger cat on Crete', 'Dora caring for a cat']
      : locale === 'el'
        ? ['Μια πορτοκαλί γάτα στην Κρήτη', 'Η Δώρα φροντίζει μια γάτα']
        : ['Eine rote Katze auf Kreta', 'Dora bei der Versorgung einer Katze'],
  )
</script>

<section id="arbeit">
  {#if language !== locale}<small>{messages[locale].fallback}</small>{/if}
  <h2 lang={language}>{fields[0].slice(0, split + 1)}<em>{fields[0].slice(split + 1)}</em></h2>
  <p lang={language}>{fields[1]}</p>
  <div class="places">
    {#each ['chania', 'peristeri'] as const as place, i (place)}
      <a href={routePrefix() + '/arbeit/' + place}>
        <img
          src={'/photos/' + place + '.webp'}
          width="1100"
          height="482"
          loading="lazy"
          alt={alt[i]}
        />
        <h3>{t[place][4]} <span aria-hidden="true">→</span></h3>
        <p>{t[place][5]}</p>
      </a>
    {/each}
  </div>
  {#if preview}<h3 lang={language}>{fields[2]}</h3>
    <p lang={language}>{fields[3]}</p>{/if}
</section>

<style>
  section {
    margin-top: 48px;
  }
  h2,
  h3,
  p {
    margin: 0;
  }
  h2,
  h3 {
    font: 400 var(--kh-size-feature)/1.15 var(--kh-family-display);
    letter-spacing: -0.045em;
  }
  em {
    font-size: var(--kh-size-accent);
  }
  section > p {
    margin: 12px 0 28px;
    font-size: var(--kh-size-lead);
    max-width: 68ch;
  }
  .places {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 40px;
  }
  a {
    display: block;
    text-decoration: none;
  }
  img {
    width: 100%;
    height: auto;
    aspect-ratio: 2.28;
    object-fit: cover;
    object-position: 50% 42%;
    border-radius: 20px;
    display: block;
  }
  a:last-child img {
    object-position: 50% 67%;
  }
  h3 {
    font-size: var(--kh-size-card);
    margin: 18px 0 8px;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  a:hover h3 {
    text-decoration: underline;
  }
  .places p {
    max-width: 55ch;
    font-weight: 400;
    font-size: var(--kh-size-body);
  }
  span {
    color: var(--kh-palette-rose);
  }
  @media (max-width: 680px) {
    section {
      margin-top: 28px;
    }
    .places {
      grid-template-columns: 1fr;
      gap: 26px;
    }
    h3 {
      font-size: var(--kh-size-entry);
      margin: 12px 0 6px;
    }
    img {
      aspect-ratio: 2;
    }
  }
</style>
