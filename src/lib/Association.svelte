<script lang="ts">
  import { association } from './association'
  import { messages, type Locale } from './i18n'
  import Icon from './Icon.svelte'
  import PageIntro from './PageIntro.svelte'
  import Postcard from './Postcard.svelte'
  let {
    locale,
    section,
    revision,
    cats = [],
    campaigns = [],
  }: {
    locale: Locale
    revision?: { fields: string[]; language: Locale }
    section: 'verein' | 'arbeit' | 'helfen' | 'chania' | 'peristeri'
    cats?: { name: string; id: string }[]
    campaigns?: { slug: string; title: string; fallback: boolean }[]
  } = $props()
  const areas = ['chania', 'peristeri'] as const
  let t = $derived(association[locale])
  let base = $derived('/' + locale)
  let copy = $derived(revision?.fields ?? t[section])
  let language = $derived(revision?.language ?? locale)
  let about = $derived(section === 'verein')
</script>

<svelte:head><title>{copy[0]} · KatzenHerz</title></svelte:head>
{#if section === 'arbeit' || section === 'helfen'}
  <PageIntro fields={copy} {language} {locale} />
  {#if section === 'helfen' && campaigns.length}
    <div class="appeals">
      <strong>{t.campaigns}</strong>
      {#each campaigns as item (item.slug)}
        <a href={base + '/aktionen/' + item.slug}
          ><span lang={item.fallback ? 'de' : locale}>{item.title} →</span>{item.fallback
            ? ' · ' + messages[locale].fallback
            : ''}</a
        >
      {/each}
    </div>
  {/if}
  <div class="tiles">
    {#if section === 'arbeit'}
      {#each areas as area (area)}
        <a href={base + '/arbeit/' + area}
          ><Postcard variant="tile" scene={area} />
          <h2>{t[area][4]} <Icon name="arrow" /></h2>
          {t[area][5]}</a
        >
      {/each}
    {:else}
      {#each ['katzen', 'schenken', 'spenden'] as path, i (path)}
        <a href={base + '/' + path}
          ><Postcard variant="tile" scene={i === 0 ? 'pirate' : i === 1 ? 'cali' : 'team'} />
          <h2>{t.offers[2 * i]} <Icon name="arrow" /></h2>
          {t.offers[2 * i + 1]}</a
        >
      {/each}
    {/if}
  </div>
{:else}
  <div class="hero">
    <Postcard variant="poster" scene={section === 'verein' ? 'team' : section} />
    <div>
      <PageIntro fields={copy} {language} {locale} />
      <a class="action" href={base + '/arbeit'}>{t.nav.arbeit} →</a>
      {#if about}<a href={base + '/kontakt'}>{t.nav.kontakt} →</a>{/if}
    </div>
  </div>
{/if}
<section>
  <h2 lang={language}>{copy[2]}</h2>
  <p lang={language}>{copy[3]}</p>
  {#if section === 'helfen'}
    <details>
      <summary>{t.faq[0]}</summary>
      <p>{t.faq[1]}</p>
    </details>
    <details>
      <summary>{t.faq[2]}</summary>
      <p>{t.faq[3]}</p>
      <a href={base + '/kontakt'}>{t.nav.kontakt} →</a>
    </details>
  {:else}
    {#if cats.length}<h2>{t.cats}</h2>
      {#each cats as cat (cat.id)}<a href={base + '/katzen/' + cat.id}>{cat.name}</a
        >{/each}{#if section === 'chania' || section === 'peristeri'}<a
          class="action"
          href={base + '/katzen?location=' + (section === 'chania' ? 'Chania' : 'Peristeri')}
          >{messages[locale].cats} · {t[section][4]}</a
        >{/if}{/if}
    {#if campaigns.length}<h2>{t.campaigns}</h2>
      {#each campaigns as item (item.slug)}<a href={base + '/aktionen/' + item.slug}>
          <span lang={item.fallback ? 'de' : locale}>{item.title} →</span>{#if item.fallback}
            · {messages[locale].fallback}{/if}</a
        >{/each}{/if}
    <a href={base + '/aktuelles'}>{t.nav.aktuelles}</a>
  {/if}
</section>

<style>
  .appeals {
    display: flex;
    align-items: center;
    gap: 4px 18px;
    flex-wrap: wrap;
    background: #edf1e8;
    padding: 12px 20px;
    border-radius: 16px;
    margin-block: 16px;
  }
  .appeals a {
    color: var(--kh-text-accent);
    display: flex;
    flex-wrap: wrap;
    min-height: 44px;
  }
  .hero :global(h1) {
    text-wrap: balance;
  }
  .hero {
    background: var(--kh-palette-cream);
    border-radius: 24px;
    padding: 5% 6%;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8%;
    align-items: center;
  }
  @media (hover: hover) and (prefers-reduced-motion: no-preference) {
    .tiles a:hover {
      transform: translateY(-3px);
    }
  }
  .tiles h2 {
    display: flex;
    justify-content: space-between;
    font: 600 var(--kh-size-caption)/1 var(--kh-family-hand);
    color: var(--kh-text-accent);
    margin: 12px 6px 6px;
  }
  .tiles {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(0, 1fr);
    gap: 30px;
    margin-top: 32px;
  }
  .tiles a {
    display: block;
    background: white;
    padding: 10px 10px 20px;
    box-shadow: var(--kh-shadow-print);
    border-radius: 6px;
    color: inherit;
    font-weight: 600;
  }
  section {
    max-width: 720px;
    margin: 52px auto;
  }
  section p {
    white-space: pre-line;
    font-size: var(--kh-size-lead);
  }
  section h2 {
    font:
      400 var(--kh-size-compact-section)/1.13 Georgia,
      serif;
    letter-spacing: -0.04em;
    color: inherit;
  }
  section a:not(.action),
  .hero a:not(.action) {
    color: var(--kh-palette-rose);
    margin-right: 12px;
  }
  a.action {
    width: auto;
    padding-inline: 24px;
    margin-right: 12px;
  }
  details {
    padding: 8px 18px;
    background: var(--kh-surface-private);
    border-radius: 14px;
    margin: 10px 0;
  }
  summary {
    display: list-item;
    padding: 10px 0;
  }
  @media (max-width: 760px) {
    section p {
      font-size: 1rem;
    }
    .hero :global(h1) {
      text-wrap: balance;
    }
    .hero {
      padding: 8% 6% 5%;
    }
    .hero,
    .tiles {
      grid-template-columns: 100%;
      grid-auto-flow: row;
      gap: 22px;
    }
    .tiles a {
      margin-right: 0;
    }
    section {
      margin-top: 32px;
    }
  }
</style>
