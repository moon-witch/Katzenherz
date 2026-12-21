<script lang="ts">
  import { giving } from './giving'
  import { mediaURL } from './profile'
  import { gallery, messages, type Locale } from './i18n'
  let {
    cat,
    locale,
    detail = false,
    preview = false,
  }: {
    cat: {
      language: Locale
      id: string
      name: string | null
      location: string
      available: boolean
      story: string
      saved: boolean
      photo: string | null
      alt: string | null
      caption: string | null
      personality: string | null
    }
    preview?: boolean
    locale: Locale
    detail?: boolean
  } = $props()
  let t = $derived(messages[locale])
</script>

<article class={{ detail }}>
  <div class="picture">
    {#if cat.photo}<img
        src={mediaURL(cat.photo, preview)}
        srcset={mediaURL(cat.photo, preview, 480) +
          ' 480w, ' +
          mediaURL(cat.photo, preview) +
          ' 1200w'}
        sizes={detail ? '(max-width:760px) 92vw, 600px' : '(max-width:760px) 45vw, 310px'}
        alt={cat.alt ?? ''}
        lang={cat.language}
      />
      {#if detail && cat.caption}<p class="caption" lang={cat.language}>{cat.caption}</p>{/if}
    {:else}<div class="photo">{t.photo}</div>{/if}
  </div>
  <div>
    {#if detail}<h1><em>{cat.name || t.colony}</em></h1>{:else}<h2>
        <a href={'/' + locale + '/katzen/' + cat.id}>{cat.name ?? t.colony}</a>
      </h2>{/if}
    {cat.location}
    {#if !cat.available}<p>{t.closed}</p>{/if}
    {#if detail}
      {#if locale !== cat.language}<p>{t.fallback}</p>{/if}
      {#if cat.personality}<strong lang={cat.language}>{cat.personality}</strong>{/if}
      <p lang={cat.language} class="story">{cat.story}</p>
      {#if cat.available}<p>{gallery[locale].monthly}</p>
        {#if preview}<button disabled>{giving[locale].sponsor}</button>{:else}
          <a class="action" href={'/' + locale + '/patenschaft/' + cat.id}
            >{giving[locale].sponsor}</a
          >{/if}{/if}
    {/if}
    <form method="POST">
      <input type="hidden" name="id" value={cat.id} />
      <button
        disabled={preview}
        name={cat.saved ? 'remove' : 'save'}
        aria-label={(cat.saved ? t.remove : t.save) +
          ' ' +
          (cat.name ?? t.colony) +
          ' ' +
          cat.location}>{cat.saved ? '♥' : '♡'} {cat.saved ? t.remove : t.save}</button
      >
    </form>
  </div>
</article>

<style>
  img {
    width: 100%;
    aspect-ratio: 1.28;
    object-fit: cover;
    display: block;
    border-radius: 6px;
  }
  .picture {
    min-width: 0;
  }
  .caption {
    font:
      700 1.5rem Caveat,
      cursive;
    text-align: center;
    margin: 10px 0;
  }
  .story {
    white-space: pre-wrap;
  }
  article.detail {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 3rem;
    background: transparent;
    box-shadow: none;
    border: 0;
    align-items: start;
    padding: 0;
  }
  .detail .picture {
    padding: 12px;
    background: white;
    box-shadow: 0 6px 15px #4026151f;
    transform: rotate(-2deg);
    margin: 10px;
  }
  .detail img {
    aspect-ratio: 1.15;
  }
  form {
    margin-top: 16px;
  }
  @media (max-width: 760px) {
    article.detail {
      grid-template-columns: 100%;
      gap: 24px;
    }
  }
</style>
