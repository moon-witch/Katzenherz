<script lang="ts">
  import { page } from '$app/state'
  import { journey } from './journey'
  import Stamp from './Stamp.svelte'
  import Favourite from './Favourite.svelte'
  import Icon from './Icon.svelte'
  import { discovery } from './discovery'
  import { giving } from './giving'
  import { mediaURL } from './profile'
  import { gallery, messages, type Locale } from './i18n'
  let {
    cat,
    locale,
    catalogue = false,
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
      gallery?: { asset?: string; alt: string }[]
      alt: string | null
      caption: string | null
      personality: string | null
    }
    preview?: boolean
    locale: Locale
    catalogue?: boolean
    detail?: boolean
  } = $props()
  let query = $derived.by(() => {
    const q = new URLSearchParams()
    for (const k of ['q', 'location', 'order', 'age', 'need', 'sex', 'catalogue', 'card']) {
      const v = page.url.searchParams.get(k)
      if (v && v.length < 160 && (k !== 'card' || v === cat.id)) q.set(k, v)
    }
    return q.size ? '?' + q : ''
  })
  let t = $derived(messages[locale])
  let choice = $state('')
  let photos = $derived(
    cat.photo
      ? [{ asset: cat.photo, alt: cat.alt ?? '' }, ...(detail ? (cat.gallery ?? []) : [])]
      : [],
  )
  function urlFor(index: number, width = 1200) {
    return (
      mediaURL(preview ? photos[index].asset! : cat.photo!, preview, width) +
      (!preview && index ? '&shot=' + index : '')
    )
  }
  let current = $derived(
    Math.max(
      0,
      photos.findIndex((_, i) => urlFor(i) === choice),
    ),
  )
</script>

{#if detail && !preview}<a
    class="back"
    href={'/' +
      locale +
      '/katzen' +
      query +
      (query.includes('card=') ? '#deck' : query ? '#cat-' + cat.id : '')}
    ><Icon name="left" />{t.cats}</a
  >{/if}
<article class={{ detail }}>
  <div>
    <div class="picture">
      {#if cat.photo}<img
          loading={catalogue ? 'lazy' : 'eager'}
          decoding="async"
          src={urlFor(current)}
          srcset={urlFor(current, 480) + ' 480w, ' + urlFor(current) + ' 1200w'}
          sizes={detail ? '(max-width:760px) 92vw, 600px' : '(max-width:760px) 45vw, 310px'}
          alt={photos[current].alt}
          lang={current ? 'de' : cat.language}
        />
        {#if detail}<div class="caption" lang={cat.language}>
            {(!current && cat.caption) || (cat.name || t.colony) + ' · ' + cat.location}
            <Icon name="heart" size={17} />
          </div>
          <Stamp city={cat.location} />{/if}
      {:else}<div class="photo">{t.photo}</div>{/if}
      <div class="heart"><Favourite {locale} {cat} {preview} /></div>
    </div>
    {#if photos.length > 1}
      <div class="strip">
        {#each photos as shot, i (shot)}
          <button
            type="button"
            aria-pressed={i === current}
            aria-label={(locale === 'el' ? 'Φωτογραφία' : locale === 'en' ? 'Photo' : 'Foto') +
              ' ' +
              (i + 1) +
              ' · ' +
              (cat.name || t.colony)}
            onclick={() => (choice = urlFor(i))}><img src={urlFor(i, 480)} alt="" /></button
          >
        {/each}
      </div>
    {/if}
  </div>
  <div>
    {#if detail}<div class="name">
        <h1><em>{cat.name || t.colony}</em></h1>
        {#if cat.available && !preview}<a class="jump" href="#offer">{gallery[locale].monthly}</a
          >{/if}
      </div>{:else}<h2>
        <a
          id={catalogue ? 'cat-' + cat.id : undefined}
          href={'/' + locale + '/katzen/' + cat.id + (catalogue ? query : '')}
          >{cat.name ?? t.colony}<Icon name="arrow" /></a
        >
      </h2>{/if}
    {cat.location}
    {#if !cat.available}<p>{t.closed}</p>{/if}
    {#if detail}
      {#if locale !== cat.language}<p>{t.fallback}</p>{/if}
      {#if cat.personality}<strong lang={cat.language}>{cat.personality}</strong>{/if}
      <p lang={cat.language} class="story">{cat.story}</p>
      {#if cat.available}<section id="offer">
          <h2>{gallery[locale].monthly}</h2>
          <p>{gallery[locale].impact} {discovery[locale].offer}</p>
          {#if preview}<button disabled>{giving[locale].sponsor}</button>{:else}
            <a class="action" href={'/' + locale + '/patenschaft/' + cat.id}
              >{giving[locale].sponsor}</a
            >{/if}
          <small>{discovery[locale].terms}</small>{#if !preview}<a
              href={'/' + locale + '/schenken?cat=' + cat.id}>{journey[locale].gift} →</a
            >{/if}
        </section>
      {/if}
    {/if}
  </div>
</article>

<style>
  .strip {
    display: flex;
    justify-content: center;
    gap: clamp(5px, 1.3vw, 12px);
    flex-wrap: wrap;
    margin: 32px 0 0;
  }
  .strip button {
    display: block;
    width: 17%;
    min-width: 44px;
    min-height: 44px;
    aspect-ratio: 1;
    border: 3px solid transparent;
    padding: 2px;
    background: none;
    border-radius: 14px;
  }
  .strip button[aria-pressed='true'] {
    border-color: var(--kh-text-accent);
  }
  article .strip img {
    height: 100%;
    border-radius: 9px;
    aspect-ratio: 1;
  }
  @media (max-width: 760px) {
    .strip {
      margin-top: 18px;
    }
    .detail:has(.strip) .picture {
      margin-bottom: 0;
    }
  }
  .back {
    gap: 8px;
    margin-bottom: 16px;
    font-size: 15px;
  }
  article {
    background: none;
    box-shadow: none;
    padding: 0;
    border: none;
    border-radius: 0;
    min-width: 0;
  }
  .picture {
    position: relative;
    min-width: 0;
  }
  .heart {
    position: absolute;
    top: 10px;
    right: 10px;
    z-index: 1;
  }
  img,
  .photo {
    display: block;
    width: 100%;
    aspect-ratio: 1.04;
    object-fit: cover;
    border-radius: 10px;
  }
  .photo {
    display: grid;
  }
  article:not(.detail) {
    position: relative;
  }
  article:not(.detail) h2 a {
    display: flex;
    justify-content: space-between;
    font: 600 var(--kh-size-caption)/1 var(--kh-family-hand);
    color: var(--kh-text-accent);
  }
  article:not(.detail) h2 a:after {
    content: '';
    position: absolute;
    inset: 0;
  }
  article.detail {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6%;
    align-items: start;
  }
  .detail .picture {
    padding: 10px 10px 0;
    background: var(--kh-surface-photo);
    box-shadow: var(--kh-shadow-print);
    transform: rotate(-2deg);
    margin: 10px 3% 28px;
  }
  .detail .heart {
    top: 16px;
    right: 16px;
  }
  .detail img,
  .detail .photo {
    aspect-ratio: var(--kh-photo-profile);
    border-radius: 0;
  }
  .caption {
    font: 600 var(--kh-size-caption)/1 var(--kh-family-hand);
    text-align: center;
    padding: 14px 14% 14px 0;
  }
  .story {
    white-space: pre-wrap;
    font-size: var(--kh-size-lead);
  }
  section {
    border-radius: 24px;
    padding: 28px;
    background: var(--kh-surface-feature);
  }
  section small {
    display: block;
    text-align: center;
    margin-top: 8px;
  }
  .jump {
    display: none;
  }
  @media (max-width: 760px) {
    .strip {
      display: flex;
      justify-content: center;
      gap: 12px;
      margin: 32px 0 0;
    }
    .strip button {
      display: block;
      width: 17%;
      min-width: 44px;
      min-height: 44px;
      aspect-ratio: 1;
      border: 3px solid transparent;
      padding: 2px;
      background: none;
      border-radius: 14px;
    }
    .strip button[aria-pressed='true'] {
      border-color: var(--kh-text-accent);
    }
    article .strip img {
      height: 100%;
      border-radius: 9px;
      aspect-ratio: 1;
    }
    @media (max-width: 760px) {
      .strip {
        margin-top: 18px;
      }
      .detail:has(.strip) .picture {
        margin-bottom: 0;
      }
    }
    .back {
      margin: 0;
    }
    article.detail {
      grid-template-columns: 100%;
      gap: 16px;
    }
    .detail img,
    .detail .photo {
      aspect-ratio: 1.3;
    }
    .name {
      display: flex;
      gap: 8px;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      margin-bottom: 10px;
    }
    h1 {
      margin: 0;
    }
    .jump {
      display: flex;
      color: white;
      background: var(--kh-action-primary);
      border-radius: 30px;
      font-size: 14px;
      padding: 6px 16px;
    }
    section {
      padding: 20px;
    }
    .story {
      font-size: 16px;
    }
  }
  @media (min-width: 370px) and (max-width: 760px) {
    img,
    .photo {
      aspect-ratio: 0.84;
    }
  }
  @media (max-width: 369px) {
    img,
    .photo {
      aspect-ratio: 1.3;
    }
  }
</style>
