<script lang="ts">
  import { routePrefix } from '$lib/routePrefix'
  import { onMount } from 'svelte'
  import { copyFor, type Post } from '$lib/account/updates'
  import type { Locale } from '$lib/i18n'
  let {
    post,
    locale,
    preview = false,
  }: { post: Post; locale: Locale; preview?: boolean } = $props()
  let base = $derived('/api/updates/' + post.id + '?' + (preview ? 'preview=1&' : '') + 'part=')
  let text = $derived(
    locale === 'en'
      ? [
          'Video unavailable. You can read the transcript.',
          'Transcript (German)',
          'Try again',
          'Back to timeline',
        ]
      : locale === 'el'
        ? [
            'Το βίντεο δεν είναι διαθέσιμο. Διαβάστε το κείμενο.',
            'Κείμενο βίντεο (γερμανικά)',
            'Δοκιμή ξανά',
            'Επιστροφή στις ενημερώσεις',
          ]
        : [
            'Das Video ist nicht verfügbar. Du kannst den Bericht als Text lesen.',
            'Text zum Video (Deutsch)',
            'Erneut versuchen',
            'Zum Verlauf',
          ],
  )
  let failed = $state(false)
  let player: HTMLVideoElement
  // The initial metadata request may already have failed before hydration.
  onMount(() => {
    if (player.error) failed = true
  })
  let copy = $derived(copyFor(post.content, locale))
  let translated = $derived(locale !== 'de' && post.content.translations[locale]?.transcript)
  let language = $derived(translated ? locale : 'de')
</script>

<div class="player">
  <video
    bind:this={player}
    controls
    playsinline
    preload="metadata"
    aria-label={post.content.videoAlt?.[copy.language] || copy.alt}
    poster={base + 'poster'}
    src={base + 'video'}
    onerror={() => (failed = true)}
  >
    <track
      kind="captions"
      srclang={language}
      label={language}
      src={base + 'captions&lang=' + language}
      default
    />
  </video>
  <article>
    {#if copy.caption}<h2 lang={copy.language}>{copy.caption}</h2>{/if}
    {#if failed}<p role="alert">{text[0]}</p>
      <button
        type="button"
        onclick={() => {
          failed = false
          player.load()
        }}>{text[2]}</button
      >{/if}
    <details open={failed || preview}>
      <summary>{translated ? text[1].split(' (')[0] : text[1]}</summary>
      <p lang={language}>{translated || post.content.transcript}</p>
    </details>
    {#if !preview}<a href={routePrefix() + '/mein-bereich/katzen/' + post.animal}>{text[3]} →</a
      >{/if}
  </article>
</div>

<style>
  .player {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: start;
    gap: 1.5rem;
  }
  video {
    background: #172d22;
    width: 100%;
    max-height: 70vh;
    aspect-ratio: 4/3;
    border-radius: 20px;
  }
  article {
    margin: 0;
    min-width: 0;
  }
  details,
  details[open] {
    position: static;
    background: #edf1e8;
    border-radius: 14px;
    box-shadow: none;
    padding: 1rem;
    margin: 1rem 0;
  }
  summary {
    font-weight: 700;
    cursor: pointer;
  }
  p {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  @media (min-width: 950px) {
    .player {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
