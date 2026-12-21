<script lang="ts">
  import Postcard from '$lib/Postcard.svelte'
  import { association } from '$lib/association'
  import { mission } from '$lib/mission'
  import Stamp from '$lib/Stamp.svelte'
  import Icon from '$lib/Icon.svelte'
  import { messages } from '$lib/i18n'
  import { mediaURL } from '$lib/profile'
  let { data } = $props()
  const links = ['verein', 'arbeit', 'helfen'] as const
  const icons = ['bowl', 'care', 'mail'] as const
  let story = $derived(mission[data.locale])
  let site = $derived(association[data.locale])
  let base = $derived('/' + data.locale)
  let t = $derived(messages[data.locale])
</script>

<section class="hero">
  <div class="album">
    {#if data.deck.length}
      {#each data.deck as cat (cat.id)}
        <a href={base + '/katzen/' + cat.id}
          ><Postcard
            variant="collage"
            src={mediaURL(cat.photo!)}
            alt={cat.alt ?? ''}
            caption={cat.name || t.colony}
          /></a
        >
      {/each}
    {:else}
      <a href={base + '/arbeit/chania'} aria-label={site.chania[4]}
        ><Postcard variant="collage" scene="cali" alt="Cali" caption="Cali" /></a
      >
      <a href={base + '/arbeit'} aria-label={site.nav.arbeit}
        ><Postcard variant="collage" scene="amber" alt="Amber" caption="Amber" /></a
      >
    {/if}
    <Stamp city={data.deck[0]?.location ?? 'Kreta'} />
  </div>
  <div>
    <h1>
      {#if data.locale.startsWith('de')}Ein Platz in<br /> deinem
        <em>Herzen.</em>{:else}{t.title}{/if}
    </h1>
    <p>{story.intro}</p>
    <a class="action" href={'/' + data.locale + '/katzen'}>{story.action} <Icon name="arrow" /></a>
    <a class="donate" href={base + '/spenden'}><Icon name="heart" /> {site.offers[4]}</a>
  </div>
</section>
<section class="mission">
  <h2>{site.impact}</h2>
  <div class="points">
    {#each story.items as item, i (item[0])}
      <div>
        <span><Icon name={icons[i]} size={26} /></span>
        <div>
          <h3>{item[0]}</h3>
          <p>{item[1]}</p>
        </div>
      </div>
    {/each}
  </div>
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
  .hero {
    display: grid;
    grid-template-columns: 52% minmax(0, 1fr);
    align-items: center;
    gap: 4%;
    padding: 5% 5% 5% 3%;
    background: var(--kh-surface-feature);
    border-radius: 24px;
    overflow: hidden;
  }
  .album {
    position: relative;
    aspect-ratio: 1.32;
  }
  .album a {
    position: absolute;
    width: 58%;
    height: 90%;
    left: 3%;
    top: 3%;
    transform: rotate(-10deg);
    display: block;
  }
  .album a:focus-visible {
    z-index: 2;
  }
  .album a:only-of-type {
    left: 21%;
  }
  .album a + a {
    left: 40%;
    top: 8%;
    transform: rotate(7deg);
  }
  .album :global(.seal) {
    left: 29%;
    bottom: -6%;
    width: 23%;
  }
  h1 {
    font-size: var(--kh-size-welcome);
  }
  .hero p {
    font-size: var(--kh-size-lead);
    margin: 16px 0;
  }
  .action,
  .donate {
    gap: 8px;
    width: auto;
  }
  .action {
    margin: 8px 18px 8px 0;
    padding-inline: 24px;
  }
  .donate,
  .mission a {
    color: var(--kh-text-accent);
  }
  .mission {
    margin-top: 68px;
    text-align: center;
  }
  .mission h2 {
    font-size: var(--kh-size-section);
  }
  .points,
  .mission .grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 4%;
    margin: 32px 0 68px;
    text-align: left;
  }
  .points > div {
    display: flex;
    gap: 16px;
  }
  .points span {
    display: grid;
    place-items: center;
    flex: none;
    width: 54px;
    height: 54px;
    border-radius: 50%;
    background: var(--kh-surface-highlight);
    color: var(--kh-text-accent);
  }
  h3 {
    font-size: 21px;
    letter-spacing: -0.03em;
    margin: 0 0 6px;
  }
  .points p {
    margin: 0;
  }
  .mission .paper,
  .mission strong {
    display: block;
  }
  .mission > a {
    margin-inline: 8px;
  }
  @media (min-width: 761px) and (max-width: 1020px) {
    .points > div {
      display: block;
    }
  }
  @media (max-width: 760px) {
    .hero,
    .points,
    .mission .grid {
      display: flex;
      flex-direction: column;
      align-items: stretch;
      gap: 24px;
    }
    .hero {
      text-align: center;
      padding: 7% 6%;
      gap: 30px;
    }
    .album {
      width: min(95%, 390px);
      margin: auto;
    }
    .hero p {
      font-size: 16px;
    }
    .action {
      width: 100%;
      margin-right: 0;
      font-size: 15px;
      padding-inline: 10px;
    }
    .mission {
      margin-top: 42px;
    }
    .points,
    .mission .grid {
      margin: 22px 0 42px;
    }
  }
</style>
