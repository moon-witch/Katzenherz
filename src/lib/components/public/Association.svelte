<script lang="ts">
  import { routePrefix } from '$lib/routePrefix'
  import { association } from '$lib/association'
  import { messages, type Locale } from '$lib/i18n'
  import Work from '$lib/Work.svelte'
  import type { Snippet } from 'svelte'
  import PageIntro from '$lib/components/common/PageIntro.svelte'
  import Help from './Help.svelte'
  import Postcard from '$lib/Postcard.svelte'
  let {
    locale,
    section,
    revision,
    cats = [],
    campaigns = [],
    work,
    projects,
  }: {
    locale: Locale
    projects?: Snippet
    work?: { fields: string[]; language: Locale }
    revision?: { fields: string[]; language: Locale }
    section: 'verein' | 'arbeit' | 'helfen' | 'chania' | 'peristeri'
    cats?: { name: string; id: string }[]
    campaigns?: { slug: string; title: string; fallback: boolean }[]
  } = $props()

  let t = $derived(association[locale])
  let base = $derived(routePrefix())
  let copy = $derived(revision?.fields ?? t[section])
  let language = $derived(revision?.language ?? locale)
  let about = $derived(section === 'verein')
</script>

{#if section === 'arbeit'}<Work {locale} {revision} preview />
{:else if section === 'helfen'}
  <Help {locale} {language} {copy} {projects} />
{:else}
  <div class="hero">
    <Postcard variant="poster" scene={section === 'verein' ? 'team' : section} />
    <div>
      <PageIntro fields={copy} {language} {locale} />
      <a class="action" href={(base || '/') + '#arbeit'}>{t.nav.arbeit}</a>
      {#if about}<a href={base + '/kontakt'}>{t.nav.kontakt}</a>{/if}
    </div>
  </div>
  <section>
    <h2 lang={language}>{copy[2]}</h2>
    <p lang={language}>{copy[3]}</p>
    {#if work}
      <details>
        <summary lang={work.language}>{work.fields[2]}</summary>
        {#if work.language !== locale}<small>{messages[locale].fallback}</small>{/if}
        <p lang={work.language}>{work.fields[3]}</p>
      </details>
    {/if}
    {#if cats.length}<h2>{t.cats}</h2>
      {#each cats as cat (cat.id)}<a href={base + '/katzen/' + cat.id}>{cat.name}</a
        >{/each}{#if section === 'chania' || section === 'peristeri'}<a
          class="action"
          href={base + '/katzen?location=' + (section === 'chania' ? 'Chania' : 'Peristeri')}
          >{messages[locale].cats} · {t[section][4]}</a
        >{/if}{/if}
    {#if campaigns.length}<h2 class="campaign-heading">{t.campaigns}</h2>
      {#each campaigns as item (item.slug)}<a href={base + '/aktionen/' + item.slug}>
          <span lang={item.fallback ? 'de' : locale}>{item.title}</span>{#if item.fallback}
            · {messages[locale].fallback}{/if}</a
        >{/each}{/if}
    <a href={base + '/aktuelles'}>{t.nav.aktuelles}</a>
  </section>{/if}

<style>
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
  section {
    max-width: 720px;
    margin: 52px auto;
  }
  section p {
    white-space: pre-line;
    font-size: var(--kh-size-lead);
  }
  section h2:not(.campaign-heading) {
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
    .hero {
      grid-template-columns: 100%;
      grid-auto-flow: row;
      gap: 22px;
    }

    section {
      margin-top: 32px;
    }
  }
</style>
