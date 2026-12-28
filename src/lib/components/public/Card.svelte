<script lang="ts">
  import { placeName } from '$lib/places'
  import { disclosure } from '$lib/motion/disclosure'
  import { price, priceText } from '$lib/giving'
  import { routePrefix } from '$lib/routePrefix'
  import { searchSuffix, searchValues } from '$lib/navigation/browse'
  import { page } from '$app/state'
  import { journey } from '$lib/journey'
  import Stamp from '$lib/Stamp.svelte'
  import Favourite from '$lib/Favourite.svelte'
  import Icon from '$lib/Icon.svelte'
  import { contributionsCopy, levels, recognition } from '$lib/contribution'
  import { discovery } from '$lib/discovery'
  import { giving } from '$lib/giving'
  import { placeholderIcon, mediaURL } from '$lib/profile'
  import { gallery, messages, type Locale } from '$lib/i18n'
  import { supportFlow } from '$lib/supportFlow'
  let {
    sponsoring = false,
    cat,
    locale,
    catalogue = false,
    depth,
    onSaved,
    detail = false,
    managing = false,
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
      caption?: string | null
      personality?: string | null
    }
    managing?: boolean
    preview?: boolean
    locale: Locale
    sponsoring?: boolean
    catalogue?: boolean
    depth?: number
    onSaved?: () => void
    detail?: boolean
  } = $props()
  let query = $derived(
    searchSuffix({
      ...searchValues(page.url.searchParams),
      ...(depth ? { page: String(depth) } : {}),
    }),
  )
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
  const tierCopy = $derived(contributionsCopy[locale])
</script>

{#if detail && !preview}<a
    class="back-link back"
    href={routePrefix() + '/katzen' + query + '#cat-' + cat.id}>{t.cats}</a
  >{/if}
<article class={{ detail, albumCard: catalogue }}>
  <div>
    <div
      class="picture"
      data-sponsor-source={(sponsoring || detail) && cat.available ? cat.id : undefined}
    >
      {#if cat.photo}<img
          loading={catalogue ? 'lazy' : 'eager'}
          decoding="async"
          src={urlFor(current)}
          width="1200"
          height="1154"
          style:height="auto"
          srcset={urlFor(current, 480) + ' 480w, ' + urlFor(current) + ' 1200w'}
          sizes={detail ? '(max-width:760px) 82vw, 530px' : '(max-width:760px) 45vw, 310px'}
          alt={photos[current].alt}
          lang={cat.language}
        />
        {#if detail}<div class="caption" lang={cat.language}>
            {(!current && cat.caption) ||
              (cat.name || t.colony) + ' · ' + placeName(cat.location, locale)}
            <Icon name="heart" size={17} />
          </div>
          <Stamp city={placeName(cat.location, locale)} />{/if}
      {:else}<div class="photo">
          <img src={placeholderIcon} width="120" height="120" alt={t.photo} />
        </div>{/if}
      <div class="heart"><Favourite {locale} {cat} {preview} {onSaved} /></div>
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
        <h1><em>{cat.name || t.colony}</em><small>{placeName(cat.location, locale)}</small></h1>
        {#if cat.available && !preview}<a class="jump" href="#offer"
            >{priceText(gallery[locale].monthly, page.data.currency)}</a
          >{/if}
      </div>{:else}<h2>
        <a
          id={catalogue ? 'cat-' + cat.id : undefined}
          href={sponsoring && cat.available
            ? routePrefix() + '/patenschaft/' + cat.id + '?auswahl=1'
            : routePrefix() + '/katzen/' + cat.id + (catalogue ? query : '')}
          >{cat.name ?? t.colony}{#if sponsoring && cat.available}<span class="select"
              >{supportFlow[locale].select} →</span
            >{/if}</a
        >
      </h2>{/if}
    {#if catalogue}
      <span class="place"><Icon name="pin" size={14} />{placeName(cat.location, locale)}</span>
      {#if cat.story}<p class="line" lang={cat.language}>{cat.story}</p>{/if}
    {:else if !detail}{placeName(cat.location, locale)}{/if}
    {#if !cat.available}<p>{t.closed}</p>{/if}
    {#if detail}
      {#if locale !== cat.language}<p>{t.fallback}</p>{/if}
      {#if cat.personality}<strong lang={cat.language}>{cat.personality}</strong>{/if}
      <p lang={cat.language} class="story">{cat.story}</p>
      {#if cat.available}<section id="offer">
          <h2>{priceText(gallery[locale].monthly, page.data.currency)}</h2>
          <p>{gallery[locale].impact} {discovery[locale].offer}</p>
          <details class="benefits" {@attach disclosure}>
            <summary>{tierCopy.impact}</summary>
            <div>
              {#each levels as amount, i (amount)}
                <p>
                  <strong>{price(amount / 100, page.data.currency)} · {tierCopy.tiers[i][0]}</strong
                  ><br />{tierCopy.tiers[i][1]}
                  {#if amount === recognition}<br />{tierCopy.optional}{/if}
                </p>
              {/each}
              <p>{tierCopy.equal}</p>
            </div>
          </details>
          {#if managing}<a class="action" href={routePrefix() + '/mein-bereich/patenschaften'}
              >{tierCopy.manage}</a
            >
          {:else if preview}<button disabled>{giving[locale].sponsor}</button>{:else}
            <a class="action" href={routePrefix() + '/patenschaft/' + cat.id + '?auswahl=1'}
              >{giving[locale].sponsor}</a
            >{/if}
          <small>{discovery[locale].terms}</small>{#if !preview}<a
              class="gift"
              href={routePrefix() + '/schenken?cat=' + cat.id}>{journey[locale].gift}</a
            >{/if}
        </section>
      {/if}
    {/if}
  </div>
</article>

<style>
  article.albumCard h2 a:has(.select) {
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 10px;
  }
  .select {
    display: block;
    color: var(--kh-text-accent);
    font: 700 var(--kh-size-small)/1.5 var(--kh-family-body, system-ui);
    margin: 0.2rem 0;
  }
  h1 small {
    display: block;
    font: 600 var(--kh-size-body) var(--kh-family-body);
    letter-spacing: normal;
    margin-top: 6px;
  }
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
    font-size: var(--kh-size-label);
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
    place-items: center;
    background: var(--kh-palette-mist);
  }
  .picture .photo img {
    width: 42%;
    height: auto;
    aspect-ratio: 1;
    object-fit: contain;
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
    margin: 10px 7% 28px;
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
  .benefits {
    margin: 0 0 16px;
  }
  .benefits summary {
    color: var(--kh-text-accent);
    min-height: 44px;
    padding: 10px 0;
    cursor: pointer;
    font-weight: 650;
  }
  .benefits > div {
    display: flow-root;
    overflow: clip;
  }
  .benefits p {
    font-size: var(--kh-size-label);
    line-height: 1.55;
    margin: 10px 0;
  }
  .gift {
    display: flex;
    justify-content: center;
    align-items: center;
    width: fit-content;
    margin: 6px auto 0;
    min-height: 44px;
    text-align: center;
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
      font-size: var(--kh-size-small);
      padding: 6px 16px;
    }
    section {
      padding: 20px;
    }
    .story {
      font-size: var(--kh-size-body);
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
  article.albumCard {
    padding: 9px 9px 15px;
    border-radius: 15px;
    background: var(--kh-surface-photo);
    box-shadow: 0 3px 14px #49351a10;
    overflow-wrap: anywhere;
    align-self: start;
  }
  .albumCard .picture {
    overflow: hidden;
    border-radius: 9px;
  }
  .albumCard .picture > img,
  .albumCard .photo {
    aspect-ratio: 1/1.05;
  }
  .albumCard .heart {
    top: 7px;
    right: 7px;
  }
  .albumCard .heart :global(button) {
    background: #fffdf5ec;
    box-shadow: 0 2px 6px #37230d16;
  }
  .albumCard .heart :global(button:hover) {
    background: white;
  }
  .albumCard:nth-child(9n + 2)::before {
    content: '';
    position: absolute;
    width: 25%;
    height: 17px;
    background: #ead4aed4;
    left: 37%;
    top: -3px;
    rotate: -5deg;
    z-index: 1;
    pointer-events: none;
  }
  article.albumCard h2 {
    margin: 12px 6px 5px;
  }
  article.albumCard h2 a {
    font-size: var(--kh-size-caption);
    line-height: 1.02;
    letter-spacing: normal;
  }
  .place {
    display: flex;
    align-items: center;
    gap: 5px;
    color: #506558;
    font-size: var(--kh-size-small);
    margin-inline: 6px;
  }
  .line {
    font: italic 400 var(--kh-size-lead)/1.36 var(--kh-family-display);
    margin: 10px 6px 0;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    overflow: hidden;
  }
  @media (max-width: 599px) {
    article.albumCard {
      padding: 6px 6px 12px;
    }
    .albumCard .picture > img,
    .albumCard .photo {
      aspect-ratio: 0.86;
    }
    .albumCard .heart {
      top: 3px;
      right: 3px;
    }
    .albumCard .heart :global(button) {
      background: radial-gradient(circle, #fffdf5ed 56%, transparent 59%);
      box-shadow: none;
    }
    article.albumCard h2 {
      margin: 9px 4px 4px;
    }
    .place,
    .line {
      margin-inline: 4px;
    }
    .line {
      font-size: var(--kh-size-label);
      margin-top: 7px;
    }
    .place {
      font-size: var(--kh-size-small);
    }
    .albumCard:nth-child(9n + 2)::before {
      height: 12px;
    }
  }
</style>
