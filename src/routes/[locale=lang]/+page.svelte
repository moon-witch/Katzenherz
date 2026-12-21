<script lang="ts">
  import Postcard from '$lib/Postcard.svelte'
  import { association } from '$lib/association'
  import { gallery, messages } from '$lib/i18n'
  import { mediaURL } from '$lib/profile'
  let { data } = $props()
  const links = ['verein', 'arbeit', 'helfen'] as const
  let site = $derived(association[data.locale])
  let base = $derived('/' + data.locale)
  let t = $derived(messages[data.locale])
</script>

<section class="hero">
  {#if data.deck.length}
    <div class="album">
      {#each data.deck.slice(0, 2) as cat (cat.id)}
        <a href={'/' + data.locale + '/katzen/' + cat.id}>
          <img src={mediaURL(cat.photo!)} alt={cat.alt ?? ''} lang={cat.language} />
          <span>{cat.name || t.colony} ♡</span>
        </a>
      {/each}
    </div>
  {:else}
    <div class="album">
      <a href={base + '/arbeit/chania'}><Postcard scene={1} /><span>Chania ♡</span></a>
      <a href={base + '/arbeit/peristeri'}><Postcard scene={2} /><span>Peristeri ♡</span></a>
    </div>
  {/if}
  <div>
    <h1>
      {#if data.locale.startsWith('de')}Ein Platz in deinem <em>Herzen.</em>{:else}{t.title}{/if}
    </h1>
    <p>{gallery[data.locale].mission}</p>
    <a class="action" href={'/' + data.locale + '/katzen'}>{t.cats} →</a>
    <a class="donate" href={base + '/spenden'}>♡ {site.offers[4]}</a>
  </div>
</section>
<section class="mission">
  <h2>{site.impact}</h2>
  <p>
    <span lang={data.pages.arbeit?.language ?? data.locale}
      >{#if data.pages.arbeit && data.pages.arbeit.language !== data.locale}<small
          lang={data.locale}
          >{t.fallback} ·
        </small>{/if}{data.pages.arbeit?.fields[3] ?? site.arbeit[3]}</span
    >
  </p>
  <div class="grid">
    {#each links as key (key)}
      <a class="paper" href={base + '/' + key}
        ><strong>{site.nav[key]} →</strong
        >{#if data.pages[key] && data.pages[key].language !== data.locale}<small>{t.fallback}</small
          >{/if}<span lang={data.pages[key]?.language ?? data.locale}
          >{data.pages[key]?.fields[1] ?? site[key][1]}</span
        ></a
      >
    {/each}
  </div>
  <a href={base + '/aktuelles'}>{site.nav.aktuelles} →</a>
  <a href={base + '/kontakt'}>{site.nav.kontakt} →</a>
</section>

<style>
  .mission {
    margin-top: 48px;
    text-align: center;
  }
  .mission h2 {
    color: inherit;
    font:
      400 2.2rem Georgia,
      serif;
  }
  .mission .grid {
    grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr));
  }
  .mission .paper {
    display: block;
    text-align: left;
    font-weight: 600;
  }
  .mission strong {
    display: block;
    font:
      700 1.8rem Caveat,
      cursive;
    margin-bottom: 8px;
  }
  .mission > a,
  .mission strong,
  .donate {
    color: var(--kh-palette-rose);
    padding: 4px 12px;
  }
  .mission > a {
    margin-top: 20px;
  }
  .hero > div:last-child {
    max-width: 530px;
  }
  @media (min-width: 761px) {
    .hero .action {
      width: auto;
      padding-inline: 24px;
    }
  }
  @media (max-width: 760px) {
    .hero {
      text-align: center;
    }
  }
  .hero {
    border-radius: 24px;
    padding: clamp(20px, 5vw, 76px);
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 7%;
    background: var(--kh-palette-cream);
  }
  .album {
    width: 48%;
    flex-shrink: 0;
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    align-items: center;
  }
  .album a {
    grid-area: 1/1/2/4;
    transform: rotate(-9deg);
    display: grid;
    background: white;
    padding: 5%;
    box-shadow: 0 6px 16px #301b1724;
    text-align: center;
    font:
      700 clamp(20px, 2.4vw, 36px) Caveat,
      cursive;
  }
  .album a:only-child {
    grid-column: 2/5;
  }
  .album a:nth-child(2) {
    grid-column: 3/6;
    transform: translateY(6%) rotate(8deg);
  }
  .album a:focus-visible {
    z-index: 2;
  }
  .album :global(svg) {
    aspect-ratio: 0.86;
    object-fit: cover;
    height: auto;
    background: var(--kh-palette-cream);
  }
  .album img {
    width: 100%;
    aspect-ratio: 0.86;
    object-fit: cover;
  }
  @media (max-width: 760px) {
    .hero {
      flex-direction: column;
      gap: 32px;
    }
    .album {
      width: min(90%, 420px);
      margin: 14px auto;
    }
  }
</style>
