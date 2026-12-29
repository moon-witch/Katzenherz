<script lang="ts">
  import { album } from '$lib/album'
  import { routePrefix } from '$lib/routePrefix'
  import Icon from '$lib/Icon.svelte'
  import Clip from './Clip.svelte'
  import { copyFor, type Post } from '$lib/account/updates'
  import { messages, type Locale } from '$lib/i18n'
  import { giving, when } from '$lib/giving'
  let {
    post,
    locale,
    timeline = false,
    preview = false,
    compact = false,
    separateImage = false,
    letter = false,
  }: {
    timeline?: boolean
    post: Post
    separateImage?: boolean
    locale: Locale
    preview?: boolean
    compact?: boolean
    letter?: boolean
  } = $props()
  function lightbox(node: HTMLDialogElement) {
    function outside(event: MouseEvent) {
      if (event.target === node) node.close()
    }
    node.addEventListener('click', outside)
    return () => node.removeEventListener('click', outside)
  }
  const photo = $derived(locale === 'en' ? 'Photo' : locale === 'el' ? 'Φωτογραφία' : 'Foto')
  let zoom = $state<HTMLDialogElement>()
  let copy = $derived(copyFor(post.content, locale))
  let audience = $derived(
    locale === 'en'
      ? ['Sponsors only', 'Only for you']
      : locale === 'el'
        ? ['Μόνο για αναδόχους', 'Μόνο για εσένα']
        : ['Nur für Paten', 'Nur für dich'],
  )
</script>

<article class={{ letter: letter && post.image, timeline }}>
  {#if post.duration}
    {#if preview}<Clip {post} {locale} {preview} />
    {:else}
      <a class="clip" href={routePrefix() + '/mein-bereich/medien/' + post.id}>
        <img
          src={'/api/updates/' + post.id + '?part=poster'}
          alt={post.content.videoAlt?.[copy.language] || copy.alt}
          lang={copy.language}
        />
        <span>▶ {locale === 'el' ? 'Βίντεο' : 'Video'} · {Math.ceil(post.duration / 1000)} s</span>
      </a>
    {/if}
  {/if}
  {#if post.image && !separateImage}
    <figure>
      {#if timeline}
        <button class="zoom" onclick={() => zoom?.showModal()}
          ><img
            loading="lazy"
            src={'/api/updates/' + post.id}
            alt={copy.alt || post.name || photo}
            lang={copy.language}
          /></button
        >
        <dialog {@attach lightbox} bind:this={zoom} aria-label={copy.alt || post.name || photo}>
          <button class="dismiss" aria-label={album[locale].close} onclick={() => zoom?.close()}
            >×</button
          >

          <img
            class="full"
            loading="lazy"
            src={'/api/updates/' + post.id}
            alt={copy.alt}
            lang={copy.language}
          />
        </dialog>
      {:else}
        <img
          src={'/api/updates/' + post.id + (preview ? '?preview=1' : '')}
          alt={copy.alt}
          lang={copy.language}
        />
      {/if}
    </figure>
  {/if}
  {#if !compact}<div class="metadata">
      <strong>{post.name ?? messages[locale].colony}</strong>
      <small><Icon name="lock" size={15} />{audience[post.personal ? 1 : 0]}</small>
    </div>
    {#if timeline}{:else if post.published}<time datetime={post.published}
        >{when(locale, post.published)}</time
      >{:else}{giving[locale].updates}{/if}{/if}
  <div class="text">
    {#if copy.language !== locale}<p>{messages[locale].fallback}</p>{/if}
    <p lang={copy.language}>{copy.story}</p>
  </div>
</article>

<style>
  article button.zoom {
    padding: 0;
    background: none;
    cursor: zoom-in;
    width: 100%;
    display: block;
  }
  dialog {
    inset: 0;
    border: none;
    background: none;
    overflow: visible;
    padding: 0;
    max-width: none;
    max-height: none;
    width: 100vw;
    height: 100dvh;
    cursor: zoom-out;
  }
  dialog[open] {
    display: grid;
    place-items: center;
  }
  dialog::backdrop {
    background: #152a24ce;
  }
  article:not(.letter) dialog img.full {
    position: relative;
    max-height: 85dvh;
    width: auto;
    max-width: 90vw;
    aspect-ratio: auto;
    object-fit: contain;
  }
  dialog .dismiss {
    position: fixed;
    inset: 0;
    width: 100%;
    height: 48px;
    border-radius: 0;
    background: none;
    display: flex;
    justify-content: flex-end;
    align-items: flex-start;
    color: white;
    font-size: var(--kh-size-card);
    padding: 10px 20px;
    cursor: zoom-out;
  }

  .clip {
    position: relative;
  }
  .clip span {
    position: absolute;
    bottom: 12px;
    left: 12px;
    background: #172d22;
    color: white;
    border-radius: 24px;
    padding: 8px 14px;
  }
  article {
    border-radius: 18px;
    padding: 22px;
    box-shadow: var(--kh-shadow-entry);
    margin: 1rem 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
  }
  article.timeline {
    margin: 0;
    border: 1px solid var(--kh-border-divider);
    border-radius: 24px;
    box-shadow: 0 5px 16px #222d2407;
    padding: clamp(14px, 2.4vw, 24px);
    line-height: 1.65;
  }
  .timeline .metadata strong {
    color: var(--kh-palette-pine);
    font: 600 var(--kh-size-card)/1.05 var(--kh-family-hand);
  }
  .timeline .metadata small {
    font-size: var(--kh-size-small);
    padding: 5px 10px;
  }
  .timeline .text p {
    margin: 0;
  }
  .timeline figure {
    margin: 0;
  }
  .timeline:not(.letter) button.zoom img {
    max-height: 72vh;
    object-fit: contain;
    border-radius: 16px;
  }
  .metadata {
    grid-row: 1;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  small {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    border-radius: 24px;
    padding: 4px 14px;
    background: #edf1e8;
  }
  figure {
    margin: 0;
  }
  img {
    display: block;
    width: 100%;
    border-radius: 16px;
    max-height: 58vh;
    object-fit: contain;
    background: var(--kh-palette-paper);
  }
  article:not(.letter) time {
    grid-row: 2;
  }
  time {
    font-size: var(--kh-size-small);
    color: var(--kh-palette-fern);
  }
  p {
    white-space: pre-wrap;
    margin: 8px 0;
  }
  article:not(.letter) img {
    aspect-ratio: var(--kh-photo-entry);
    object-fit: cover;
    border-radius: 10px;
  }
  @media (max-width: 760px) {
    article {
      padding: 14px;
    }
    article:not(.letter) img {
      aspect-ratio: var(--kh-photo-entry-phone);
    }
  }
  .letter {
    background: none;
    border: none;
    box-shadow: none;
    padding: 0;
    gap: 1.6rem;
  }
  .letter figure {
    background: white;
    padding: 12px;
    box-shadow: 0 6px 20px #4524081a;
    transform: rotate(-3deg);
    margin: max(10px, 3%);
  }
  .letter img {
    aspect-ratio: var(--kh-photo-poster);
    object-fit: cover;
    border-radius: 2px;
  }
  .letter .metadata {
    grid-row: auto;
  }
  @media (min-width: 761px) {
    .letter {
      grid-template-columns: 46% minmax(0, 1fr);
      grid-template-rows: auto 1fr;
    }
    .letter figure {
      grid-row: 1/3;
      align-self: start;
    }
  }
</style>
