<script lang="ts">
  import SearchHead from '$lib/SearchHead.svelte'

  import ListPages from '$lib/components/common/ListPages.svelte'
  import { archiveText } from '$lib/editorial/story'
  import { messages } from '$lib/i18n'
  import PageIntro from '$lib/components/common/PageIntro.svelte'
  import { association } from '$lib/association'
  import { impact } from '$lib/impact'
  import { giving, when } from '$lib/giving'
  let { data } = $props()
  let locale = $derived(data.locale)
  let title = $derived(
    data.archiveOnly
      ? locale === 'en'
        ? 'Stories from the archive'
        : locale === 'el'
          ? 'Ιστορίες από το αρχείο'
          : 'Geschichten aus dem Archiv'
      : impact[locale].news,
  )
  let fields = $derived(data.pages.aktuelles?.fields ?? association[locale].aktuelles)
</script>

<SearchHead
  heading={data.archiveOnly ? title : fields[0]}
  body={fields[1]}
  language={data.pages.aktuelles?.language}
  type="CollectionPage"
  items={data.stories.map((s) => '/' + s.kind + '/' + s.id)}
/>

<PageIntro
  {locale}
  {fields}
  heading={data.archiveOnly ? title : undefined}
  language={data.pages.aktuelles?.language ?? locale}
/>
<p role="status">{impact[locale].news} · {data.total}</p>
<div class="grid">
  {#each data.stories as item (item.kind + item.id)}
    <a
      class="paper"
      href={data.prefix +
        '/' +
        item.kind +
        '/' +
        item.id +
        (data.page > 1 && item.kind === 'aktuelles' ? '?page=' + data.page : '')}
    >
      {#if item.image}<img
          loading="lazy"
          decoding="async"
          src={'/api/stories/' + item.image + '?w=480'}
          alt=""
        />{/if}
      <small
        >{item.archive
          ? archiveText(locale)[0] + (item.original ? ' · ' + when(locale, item.original) : '')
          : when(locale, item.published)} · {item.kind === 'erinnerung'
          ? locale === 'en'
            ? 'In memory'
            : locale === 'el'
              ? 'Στη μνήμη'
              : 'In Erinnerung'
          : item.archive
            ? item.location
            : impact[locale].news}</small
      >
      <strong lang={item.fallback ? 'de' : locale}>{item.title ?? messages[locale].colony}</strong>
      {#if item.excerpt}<span lang={item.fallback ? 'de' : locale}>{item.excerpt}</span>{/if}
      {#if item.fallback}<small>{messages[locale].fallback}</small>{/if}
    </a>
  {:else}<p>
      {giving[locale].empty}
      <a href={(data.prefix || '/') + '#arbeit'}>{association[locale].nav.arbeit}</a>
    </p>{/each}
</div>

<ListPages
  {locale}
  base={data.prefix + '/aktuelles'}
  values={{ page: String(data.page) }}
  size={data.size}
  total={data.total}
/>

<style>
  .grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 30px;
  }
  img {
    width: 100%;
    aspect-ratio: 1.35;
    object-fit: cover;
  }
  a.paper {
    overflow-wrap: anywhere;
    min-width: 0;
    padding: 10px 10px 20px;
    align-content: start;
    border-radius: 4px;
    box-shadow: var(--kh-shadow-print);
    display: grid;
    gap: 8px;
  }
  a.paper:has(span) {
    padding: clamp(16px, 2vw, 28px);
    gap: 14px;
  }
  span {
    font-size: 1rem;
    line-height: 1.55;
    font-weight: var(--kh-weight-body);
    color: var(--kh-text-primary);
  }
  strong {
    font: 600 var(--kh-size-caption)/1 var(--kh-family-hand);
    color: var(--kh-text-accent);
    grid-row: 2;
  }
  @media (min-width: 600px) and (max-width: 980px) {
    .grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 22px;
    }
  }
  @media (max-width: 599px) {
    .grid {
      grid-template-columns: 100%;
      gap: 24px;
    }
  }
</style>
