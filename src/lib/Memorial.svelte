<script lang="ts">
  import { messages, type Locale } from './i18n'
  let {
    id,
    name,
    image,
    copy,
    locale,
    preview = false,
  }: {
    id: string
    name: string | null
    image: boolean
    copy: { story: string; alt: string; language: string }
    locale: Locale
    preview?: boolean
  } = $props()
  let labels = $derived(
    locale === 'en'
      ? [
          'In memory of',
          'Always with us',
          'Thank you for being there',
          'Private messages stay in your account.',
          'Stories',
        ]
      : locale === 'el'
        ? [
            'Στη μνήμη',
            'Πάντα μαζί μας',
            'Ευχαριστούμε για τη στήριξη',
            'Τα προσωπικά μηνύματα παραμένουν ιδιωτικά.',
            'Ιστορίες',
          ]
        : [
            'In Erinnerung an',
            'Für immer bei uns',
            'Danke für eure Begleitung',
            'Persönliche Nachrichten bleiben im geschützten Bereich.',
            'Zurück zu den Geschichten',
          ],
  )
</script>

<div class="tribute" lang={locale}>
  <div class={image ? 'hero split' : 'hero'}>
    {#if image}
      <figure class="print">
        <img
          src={'/api/gedenken/' + id + (preview ? '?preview=1' : '')}
          alt={copy.alt}
          lang={copy.language}
        />
        <figcaption>{labels[1]} ♡</figcaption>
      </figure>
    {/if}
    <section>
      <h1>{labels[0]} <em>{name ?? messages[locale].colony}</em></h1>
      {#if copy.language !== locale}<small>{messages[locale].fallback}</small>{/if}
      <p lang={copy.language}>{copy.story}</p>
      {#if !preview}<a href={'/' + locale + '/aktuelles'}>{labels[4]} →</a>{/if}
    </section>
  </div>
  <footer>
    <h2>{labels[2]}</h2>
    <p>{labels[3]}</p>
  </footer>
</div>

<style>
  .hero {
    background: #f5e9d8;
    padding: clamp(20px, 4vw, 60px);
    border-radius: 26px;
  }
  figure.print {
    order: 0;
    padding: 12px;
    width: 94%;
    margin: 1rem auto;
    text-align: center;
    font:
      700 1.65rem Caveat,
      cursive;
  }
  img {
    display: block;
    width: 100%;
    margin-bottom: 10px;
  }
  p {
    white-space: pre-wrap;
    line-height: 1.75;
  }
  section {
    min-width: 0;
  }
  a {
    color: var(--kh-palette-rose);
  }
  footer {
    max-width: 760px;
    margin: 3rem auto;
  }
  h2 {
    font:
      400 2rem Georgia,
      serif;
    color: inherit;
    letter-spacing: -0.04em;
  }
</style>
