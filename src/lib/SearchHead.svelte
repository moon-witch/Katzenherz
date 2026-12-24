<script lang="ts">
  import { socialProfiles } from './social'
  import { page } from '$app/state'
  import { locales, type Locale } from './i18n'
  import { jsonLd, indexPolicy, snippet, labels } from './search'
  let {
    heading,
    body,
    language,
    photo = '',
    alt = '',
    type = 'WebPage',
    article,
    questions = [],
    items = [],
  }: {
    heading: string
    body: string
    language?: string
    photo?: string
    alt?: string | null
    type?: 'WebPage' | 'CollectionPage' | 'AboutPage' | 'ContactPage'
    article?: {
      byline: string
      published: string | null
      modified?: string | null
      location: string
      source: string
    }
    questions?: readonly string[]
    items?: string[]
  } = $props()
  const settings = $derived(page.data as { locale: Locale; origin: string; path: string })
  const locale = $derived(settings.locale)
  const policy = $derived(indexPolicy(settings.path, page.url.searchParams))
  const root = $derived(settings.origin)
  const urlFor = (l: Locale) => root + '/' + l + settings.path + policy.suffix
  const url = $derived(urlFor(locale))
  const image = $derived(root + (photo || '/icons/app-512.png'))
  const text = $derived(snippet(heading, body))
  const title = $derived(policy.number === 1 ? text.title : excerptTitle())
  function excerptTitle() {
    return text.title.replace(
      / · KatzenHerz$/,
      ' · ' + labels(locale).page + ' ' + policy.number + ' · KatzenHerz',
    )
  }
  const localeCodes = { de: 'de_DE', 'de-CH': 'de_CH', en: 'en_GB', el: 'el_GR' }
  const graph = $derived.by(() => {
    const org = { '@id': root + '/#organization' }
    const site = { '@id': root + '/#website' }
    const main = { '@id': url + '#page' }
    return {
      '@context': 'https://schema.org',
      '@graph': [
        {
          ...org,
          '@type': 'Organization',
          name: 'KatzenHerz',
          url: root + '/de',
          logo: root + '/logo.png',
          sameAs: Object.values(socialProfiles),
        },
        {
          ...site,
          '@type': 'WebSite',
          url: root + '/de',
          name: 'KatzenHerz',
          publisher: org,
          inLanguage: locales,
        },
        {
          ...main,
          '@type': type,
          url,
          name: title,
          description: text.description,
          inLanguage: language ?? locale,
          isPartOf: site,
          publisher: org,
          ...(photo ? { image } : {}),
          ...(questions.length
            ? {
                hasPart: {
                  '@type': 'Question',
                  name: questions[0],
                  inLanguage: locale,
                  acceptedAnswer: { '@type': 'Answer', text: questions[1] },
                },
              }
            : {}),
          ...(items.length
            ? {
                mainEntity: {
                  '@type': 'ItemList',
                  itemListElement: items.map((href, i) => ({
                    '@type': 'ListItem',
                    position: i + 1,
                    url: root + '/' + locale + href,
                  })),
                },
              }
            : {}),
        },
        ...(article
          ? [
              {
                '@type': 'Article',
                '@id': url + '#article',
                mainEntityOfPage: main,
                headline: heading,
                inLanguage: language ?? locale,
                description: text.description,
                publisher: org,
                ...(article.byline
                  ? {
                      author: {
                        '@type': article.byline === 'KatzenHerz' ? 'Organization' : 'Person',
                        name: article.byline,
                      },
                    }
                  : {}),
                ...(article.location
                  ? { contentLocation: { '@type': 'Place', name: article.location } }
                  : {}),
                ...(article.modified ? { dateModified: article.modified } : {}),
                ...(article.published ? { datePublished: article.published } : {}),
                ...(/^https:\/\/www\.katzenherz\.ch\//.test(article.source)
                  ? { isBasedOn: article.source.split('#')[0] }
                  : {}),
                ...(photo ? { image } : {}),
              },
            ]
          : []),
      ],
    }
  })
</script>

<svelte:head>
  <title>{title}</title>
  {#if policy.index && page.status === 200 && !page.data.failed && !(page.data.campaign?.slug === 'winter' && !page.data.campaign?.revision)}
    <meta name="description" content={text.description} lang={language ?? locale} />
    <link rel="canonical" href={url} />
    {#each locales as lang (lang)}
      <link rel="alternate" hreflang={lang} href={urlFor(lang)} />
    {/each}
    <meta property="og:type" content={article ? 'article' : 'website'} />
    <meta property="og:site_name" content="KatzenHerz" />
    <meta property="og:title" content={title} />
    <meta property="og:description" content={text.description} />
    <meta property="og:url" content={url} />
    <meta property="og:locale" content={localeCodes[locale]} />
    <meta property="og:image" content={image} />
    <meta property="og:image:alt" content={photo ? alt || heading : 'KatzenHerz'} />
    <meta name="twitter:card" content={photo ? 'summary_large_image' : 'summary'} />
    <!-- The wrapper is static. jsonLd escapes every angle bracket and ampersand in the data. -->
    <!-- eslint-disable-next-line svelte/no-at-html-tags -->
    {@html '<script type="application/ld+json">' + jsonLd(graph) + '</scr' + 'ipt>'}
  {/if}
</svelte:head>
