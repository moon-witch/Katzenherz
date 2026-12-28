<script lang="ts">
  import { routePrefix } from '$lib/routePrefix'
  import Postcard from '$lib/Postcard.svelte'
  import { messages, type Locale } from '$lib/i18n'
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
      <Postcard
        variant="poster"
        city=""
        language={copy.language}
        alt={copy.alt}
        caption={labels[1]}
        src={'/api/gedenken/' + id + (preview ? '?preview=1' : '')}
      />
    {/if}
    <section>
      <h1>{labels[0]} <em>{name ?? messages[locale].colony}</em></h1>
      {#if copy.language !== locale}<small>{messages[locale].fallback}</small>{/if}
      <p lang={copy.language}>{copy.story}</p>
      {#if !preview}<a href={routePrefix() + '/aktuelles'}>{labels[4]}</a>{/if}
    </section>
  </div>
  <footer>
    <h2>{labels[2]}</h2>
    <p>{labels[3]}</p>
  </footer>
</div>

<style>
  .hero {
    background: var(--kh-surface-feature);
    padding: 5% 6%;
    gap: 8%;
    align-items: center;
    border-radius: 24px;
  }
  h1 {
    text-wrap: balance;
  }
  @media (max-width: 760px) {
    .hero {
      align-items: stretch;
      gap: 24px;
      padding: 8% 6% 5%;
    }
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
      400 var(--kh-size-card) Georgia,
      serif;
    color: inherit;
    letter-spacing: -0.04em;
  }
</style>
