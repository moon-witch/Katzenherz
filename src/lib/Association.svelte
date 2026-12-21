<script lang="ts">
  import { association } from './association'
  import { messages, type Locale } from './i18n'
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
  <div class="tiles">
    {#if section === 'arbeit'}
      {#each areas as area, i (area)}
        <a href={base + '/arbeit/' + area}
          ><Postcard scene={i + 1} />
          <h2>{t[area][4]} →</h2>
          {t[area][5]}</a
        >
      {/each}
    {:else}
      {#each ['katzen', 'schenken', 'spenden'] as path, i (path)}
        <a href={base + '/' + path}
          ><Postcard scene={i} />
          <h2>{t.offers[2 * i]} →</h2>
          {t.offers[2 * i + 1]}</a
        >
      {/each}
    {/if}
  </div>
{:else}
  <div class="hero">
    <div class="print">
      <Postcard scene={about ? 0 : section === 'chania' ? 1 : 2} />{about ? 'KatzenHerz' : copy[4]} ♡
    </div>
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
      {#each cats as cat (cat.id)}<a href={base + '/katzen/' + cat.id}>{cat.name} →</a>{/each}{/if}
    {#if campaigns.length}<h2>{t.campaigns}</h2>
      {#each campaigns as item (item.slug)}<a href={base + '/aktionen/' + item.slug}>
          <span lang={item.fallback ? 'de' : locale}>{item.title} →</span>{#if item.fallback}
            · {messages[locale].fallback}{/if}</a
        >{/each}{/if}
    <a href={base + '/aktuelles'}>{t.nav.aktuelles} →</a>
  {/if}
</section>

<style>
  .hero {
    background: var(--kh-palette-cream);
    border-radius: 24px;
    padding: clamp(20px, 5vw, 68px);
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6%;
    align-items: center;
  }
  .print {
    padding: 12px;
    text-align: center;
    font:
      700 1.65rem Caveat,
      cursive;
    order: 0;
  }
  .tiles {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(0, 1fr);
    gap: 24px;
    margin-top: 32px;
  }
  .tiles a {
    display: block;
    background: white;
    padding: 14px 14px 26px;
    box-shadow: 0 6px 20px #4524081c;
    border-radius: 6px;
    color: inherit;
    font-weight: 600;
  }
  section {
    max-width: 720px;
    margin: 52px auto;
  }
  section h2 {
    font:
      400 2.2rem/1.1 Georgia,
      serif;
    letter-spacing: -0.04em;
    color: inherit;
  }
  section a,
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
    background: var(--kh-palette-cream);
    border-radius: 14px;
    margin: 10px 0;
  }
  summary {
    display: list-item;
    padding: 10px 0;
  }
  @media (max-width: 760px) {
    .hero,
    .tiles {
      grid-template-columns: 100%;
      grid-auto-flow: row;
      gap: 22px;
    }
    .tiles a {
      margin-right: 0;
    }
    .print {
      width: 96%;
      margin: 12px auto;
    }
    section {
      margin-top: 32px;
    }
  }
</style>
