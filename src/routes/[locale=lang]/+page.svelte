<script lang="ts">
  import { priceText } from '$lib/giving'
  import { campaignMoney } from '$lib/giving'
  import '$lib/motion/hover.css'
  import { pressFeedback } from '$lib/motion/press'
  import { reveal } from '$lib/motion/reveal'
  import { onMount } from 'svelte'
  import { review } from '$lib/review2026'
  import { journal } from '$lib/homeJournal'
  import HomeLetter from '$lib/HomeLetter.svelte'
  import HomeCat from '$lib/HomeCat.svelte'
  import HomePhotos from '$lib/HomePhotos.svelte'
  import SearchHead from '$lib/SearchHead.svelte'
  import { labels } from '$lib/search'
  import { mediaURL } from '$lib/profile'
  import HomeSelection from '$lib/HomeSelection.svelte'
  import Work from '$lib/Work.svelte'
  import Deck from '$lib/Deck.svelte'
  import { journey, appeal, day } from '$lib/journey'
  import { messages } from '$lib/i18n'
  import { association } from '$lib/association'
  import { homeCopy } from '$lib/homeCopy'
  import '$lib/motion/appeal.css'
  import { mission } from '$lib/mission'
  import Icon from '$lib/Icon.svelte'
  import { giving } from '$lib/giving'
  import { impact } from '$lib/impact'
  let { data } = $props()
  let l = $derived(data.locale),
    base = $derived(data.prefix),
    j = $derived(journey[l]),
    site = $derived(association[l]),
    t = $derived(messages[l])
  const copy = $derived(homeCopy[l])
  const introTitle = $derived(site.verein[0].split(', '))
  let selected = $state(''),
    active = $derived(data.deck.find((c) => c.id === selected) ?? data.deck[0])
  export const snapshot = {
    capture: () => selected,
    restore: (id: string) => {
      selected = id
    },
  }
  let c = $derived(data.appeals.find((a) => a.id === data.home.campaign?.id) ?? data.appeals[0]),
    item = $derived(c && appeal(c, l, base)),
    other = $derived(
      data.appeals
        .filter((a) => a.id !== c?.id)
        .slice(0, 2)
        .map((a) => appeal(a, l, base)),
    )
  let companion = $state(true)
  onMount(() => {
    try {
      companion = localStorage.getItem('kh-hide-cat') !== 'yes'
    } catch {
      /* Storage is optional. */
    }
  })
  function toggleCat() {
    companion = !companion
    try {
      localStorage.setItem('kh-hide-cat', companion ? 'no' : 'yes')
    } catch {
      /* Keep this visit's preference. */
    }
  }
  const note = $derived(journal[l])
  // Give a second cat a story when Pirate is already in the postcard stack.
  const bandito = $derived(data.deck.some((cat) => cat.alternate === 'bandito'))
  const region = $derived(bandito ? 'chania' : 'peristeri')
  const icons = ['bowl', 'care', 'mail'] as const
</script>

<SearchHead
  heading={labels(l).home}
  body={priceText(copy.intro, data.currency)}
  photo={data.deck[0]?.photo ? mediaURL(data.deck[0].photo) : ''}
  alt={data.deck[0]?.alt}
/>

{#snippet donate()}
  <a href={base + '/spenden'}>{copy.once}</a>
{/snippet}

<div
  class="interactive-paper"
  {@attach pressFeedback}
  {@attach reveal(
    '.letter, .current, .mission h2, .points > div, .people figure, .people blockquote, #arbeit h2, .places a, .picks a, .recovery, .closing h2',
  )}
>
  {#if data.showReview}
    <a class="year-note" href={base + '/jahresrueckblick-2026'}
      ><Icon name="heart" size={16} filled />{review[l].title}<Icon name="arrow" size={17} /></a
    >
  {/if}
  {#if companion}<HomeCat locale={l} />{/if}
  {#if active}<Deck
      secondary={donate}
      member={data.member}
      cats={data.deck}
      locale={l}
      {active}
      choose={(id) => (selected = id)}
    />
  {:else}<section class="intro">
      <HomePhotos locale={l} />
      <div class="story-entry">
        <span class="identity">{note.identity}</span>
        <h1>{copy.title[0]} <em>{copy.title[1]}</em></h1>
        <p>{priceText(copy.intro, data.currency)}</p>
        <div class="intro-links">
          {#if data.canSponsor}
            <a class="action" href={base + '/katzen'}>{copy.meet} <Icon name="arrow" size={18} /></a
            >
            {@render donate()}
          {:else}
            <a class="action" href={base + '/spenden'}
              >{copy.once} <Icon name="heart" size={18} /></a
            >
            <a href={base + '#arbeit'}>{site.nav.arbeit}</a>
          {/if}
        </div>
      </div>
    </section>{/if}
  <section class="mission">
    <h2>{copy.impact[0]} <em>{priceText(copy.impact[1], data.currency)}</em> {copy.impact[2]}</h2>
    <p>{copy.monthly}</p>
    <div class="points">
      {#each mission[l].items as row, i (row[0])}<div>
          <span><Icon name={icons[i]} size={30} /></span>
          <div>
            <h3>{row[0]}</h3>
            <p>{row[1]}</p>
          </div>
        </div>{/each}
    </div>
    {#if data.canSponsor}
      <a class="catalogue" href={base + '/katzen'}
        ><Icon name="paw" size={18} />{j.all}<Icon name="arrow" size={18} /></a
      >
    {:else}
      <a class="catalogue" href={base + '#arbeit'}
        ><Icon name="paw" size={18} />{site.nav.arbeit}<Icon name="arrow" size={18} /></a
      >
    {/if}
  </section>
  <HomeLetter locale={l} />
  {#if item}
    <article class="current" id="hauptaktion">
      {#if item.src}<figure>
          <img src={item.src} alt={item.alt ?? ''} lang={item.lang} />
        </figure>{/if}
      <div>
        <small><b>{j.project}</b>{item.lang !== l ? ' · ' + t.fallback : ''}</small>
        <h2 lang={item.lang}>{item.title}</h2>
        <p lang={item.demo ? l : item.lang}>{item.demo ? note.winter : item.purpose}</p>
        <small>{giving[l].by} {day(c, l)}{item.demo ? ' · ' + j.demo : ''}</small>
      </div>
      <div class="target">
        <div>
          <strong>{campaignMoney(l, c.total, data)}</strong>
          <span>{giving[l].goal} {campaignMoney(l, c.target, data)}</span>
        </div>
        <div
          class="appeal-track"
          role="progressbar"
          aria-label={giving[l].goal}
          aria-valuenow={Math.round(Math.min(100, (100 * c.total) / c.target))}
          style:--raised={Math.min(100, (100 * c.total) / c.target) + '%'}
        >
          <div><span><Icon name="paw" size={16} /></span></div>
        </div>
        {#if c.total > 0}<small class="thanks"
            >{c.total >= c.target ? note.reached : copy.thanks}</small
          >{/if}
        <a class="action" href={item.href}>{item.demo ? copy.shelter : j.give}</a>
      </div>
    </article>
    {#if other.length}<div class="more">
        {#each other as a (a.href)}<a href={a.href}
            >{#if a.src}<img src={a.src} alt="" />{/if}<span lang={a.lang}>{a.title}</span>{a.demo
              ? ' · ' + j.demo
              : ''}{a.lang !== l ? ' · ' + t.fallback : ''}</a
          >{/each}<a href={base + '/helfen#aktionen'}>{j.more} ({data.count})</a>
      </div>{/if}
  {:else if data.unavailable}<p role="status">{j.failed}</p>{/if}
  {#if data.results}<a class="results" href={base + '/helfen#ergebnisse'}
      >{j.projects} · {impact[l].results}</a
    >{/if}
  <section class="people">
    <div>
      <h2>{introTitle[0]}, <em>{introTitle.slice(1).join(', ')}</em></h2>
      <p lang={data.pages.verein?.language ?? l}>
        {data.pages.verein?.fields[1] ?? site.verein[1]}
      </p>
      <blockquote>«{copy.quote}» <cite>— Pascale</cite></blockquote>
      <a href={base + '/verein'}>{copy.about} →</a>
    </div>
    {#each ['piroska', 'dora'] as const as person (person)}
      <figure>
        <img
          loading="lazy"
          src={person === 'piroska' ? '/photos/piroska-tabby.jpg' : '/photos/dora-aizac.webp'}
          alt={note[person]}
        />
        <figcaption>
          <strong>{person === 'piroska' ? 'Piroska · Chania' : 'Dora · Peristeri'}</strong>{copy[
            person
          ]}
          <details>
            <summary>{copy.day[person][0]}<span aria-hidden="true">+</span></summary>
            <div>
              <p>{copy.day[person][1]}</p>
              <p>{copy.day[person][2]}</p>
              <img
                src={'/photos/' + person + '-collage.webp'}
                loading="lazy"
                alt={copy.day[person][0]}
              />
            </div>
          </details>
        </figcaption>
      </figure>
    {/each}
  </section>
  <Work locale={l} revision={data.pages.arbeit} />
  <div class="journal">
    <article class="recovery">
      <figure>
        <img
          src={bandito ? '/photos/bandito.webp' : '/photos/pirate.webp'}
          loading="lazy"
          alt={bandito ? 'Bandito' : 'Pirate'}
        />
        <figcaption>{bandito ? 'Bandito · Chania' : 'Pirate · Peristeri'}</figcaption>
      </figure>
      <div>
        <h2>{bandito ? copy.veranda : copy.story}</h2>
        <p>{bandito ? copy.bandito : copy.recovery}</p>
        <a href={base + '/arbeit/' + region}>{site[region][0]} →</a>
      </div>
    </article>
    <HomeSelection home={data.home} locale={l} />
  </div>
  <section class="closing">
    <div class="perch"><span class="keepsake"><Icon name="heart" size={24} /></span></div>
    <h2>{copy.closing[0]} <em>{copy.closing[1]}</em></h2>
    {#if active?.photo}
      <img
        class="portrait"
        src={mediaURL(active.photo, false, 480)}
        loading="lazy"
        alt={active.alt ?? active.name ?? t.colony}
        width="88"
        height="88"
      />
    {/if}
    <p>
      {active?.name
        ? priceText(note.together(active.name), data.currency)
        : data.canSponsor
          ? copy.invitation
          : copy.empty}
    </p>
    <div class="intro-links">
      {#if active}
        <a class="action" href={base + '/patenschaft/' + active.id}
          >{active.name ? j.support(active.name) : giving[l].sponsor}<Icon
            name="heart"
            size={18}
          /></a
        >
        <div class="alternatives">
          <a href={base + '/katzen'}>{note.other}</a>{@render donate()}
        </div>
      {:else if data.canSponsor}
        <a class="action" href={base + '/katzen'}
          >{giving[l].sponsor} <Icon name="heart" size={18} /></a
        >
        {@render donate()}
      {:else}
        <a class="action" href={base + '/spenden'}>{copy.once} <Icon name="heart" size={18} /></a>
      {/if}
    </div>
  </section>
  <button type="button" class="companion-toggle" onclick={toggleCat}>
    <Icon name="paw" size={16} />{companion ? note.hide : note.show}
  </button>
</div>

<style>
  .year-note {
    display: flex;
    align-items: center;
    gap: 9px;
    width: fit-content;
    margin: 0 0 8px auto;
    padding: 10px 24px 10px 16px;
    background:
      linear-gradient(45deg, var(--kh-palette-blush) 50%, var(--kh-palette-cream) 51%) top right /
        16px 16px no-repeat,
      var(--kh-palette-petal);
    border-radius: 14px 0 14px 14px;
    color: var(--kh-text-accent);
    font-weight: 800;
    text-decoration: none;
    min-height: 44px;
    transition:
      background-color 0.25s ease,
      color 0.25s ease;
  }
  .year-note:hover {
    background-color: var(--kh-palette-blush);
  }

  .interactive-paper {
    position: relative;
    isolation: isolate;
    padding-bottom: 48px;
  }
  @media (prefers-reduced-motion: no-preference) {
    .interactive-paper :global(.places) {
      row-gap: 60px;
      padding-top: clamp(30px, 3.2vw, 44px);
    }
  }
  .intro {
    display: grid;
    grid-template-columns: 45% 1fr;
    align-items: center;
    gap: 5%;
    padding: clamp(24px, 4vw, 56px);
    background: var(--kh-surface-deck);
    border-radius: 22px;
    margin-bottom: 24px;
  }
  .current small b {
    color: var(--kh-text-accent);
  }
  .intro h1 em {
    display: inline-block;
    font-size: 1.14em;
    rotate: -3deg;
  }
  .intro h1 {
    font-size: clamp(31px, 3.7vw, 54px);
    line-height: 1.06;
    text-wrap: balance;
  }
  .intro p,
  .mission > p {
    font-size: clamp(16px, 1.35vw, 19px);
    max-width: 62ch;
    margin: 0 0 14px;
    text-wrap: pretty;
  }
  .intro-links {
    display: flex;
    align-items: center;
    gap: 4px 20px;
    flex-wrap: wrap;
  }
  .catalogue {
    color: var(--kh-text-accent);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    justify-self: center;
    gap: 8px;
    min-height: 44px;
    padding: 8px 16px;
    border-radius: 999px;
    background: var(--kh-palette-petal);
    border: 1px solid var(--kh-palette-blush);
    font-size: 15px;
    line-height: 1.25;
    text-align: center;
  }
  .catalogue :global(svg) {
    flex: none;
  }
  .catalogue:hover {
    border-color: var(--kh-text-accent);
    text-decoration: none;
  }
  @media (max-width: 360px) {
    .catalogue {
      padding-inline: 10px;
      gap: 5px;
      font-size: 14px;
    }
  }

  .current {
    display: grid;
    grid-template-columns: 20% minmax(0, 1fr) 29%;
    gap: 3%;
    align-items: center;
    padding: 16px 3%;
    background: #edf1e8;
    border-radius: 22px;
  }
  .current:not(:has(figure)) {
    grid-template-columns: minmax(0, 1fr) 29%;
  }
  figure {
    margin: 0;
    transform: rotate(-3deg);
    border: 7px solid #fffef9;
    box-shadow: var(--kh-shadow-print);
  }
  figure img {
    display: block;
    width: 100%;
    aspect-ratio: 1.9;
    object-fit: cover;
  }
  h2 {
    font:
      400 clamp(29px, 2.7vw, 40px)/1.14 Georgia,
      serif;
    letter-spacing: -0.04em;
  }
  .current h2 {
    font-size: clamp(24px, 2.1vw, 32px);
    line-height: 1.18;
    margin: 5px 0;
  }
  .current p {
    margin: 4px 0;
    text-wrap: pretty;
  }
  .target > div:first-child,
  .more {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
  }
  .target span,
  .target strong {
    white-space: nowrap;
  }
  .action {
    width: auto;
    font-size: 16px;
    padding: 10px 24px;
    min-height: 44px;
  }
  .current .action {
    width: 100%;
    padding: 10px;
  }
  .mission,
  .interactive-paper :global(#arbeit) {
    margin-top: clamp(44px, 5vw, 80px);
  }
  .mission h2,
  .people h2,
  .closing h2,
  .recovery h2 {
    margin: 0 0 12px;
    text-wrap: balance;
    font-family: var(--kh-family-display);
  }
  .mission h2 em {
    white-space: nowrap;
  }
  .mission h2 em,
  .people em,
  .closing em {
    font-size: 1.2em;
  }
  .mission,
  .closing {
    text-align: center;
  }
  .mission > p,
  .closing p {
    margin-inline: auto;
    max-width: 49ch;
  }
  .mission .catalogue {
    margin-top: 34px;
  }
  .points {
    text-align: left;
  }
  .current,
  .people,
  .journal {
    margin-top: clamp(48px, 6vw, 88px);
  }
  .people {
    display: grid;
    grid-template-columns: 1.18fr 1fr 1fr;
    gap: 4%;
    align-items: start;
  }
  .people > div {
    align-self: start;
  }
  .people figure {
    border: none;
    box-shadow: none;
    transform: none;
  }
  .people figure > img {
    aspect-ratio: 1;
    object-fit: contain;
    border: 6px solid white;
    box-shadow: var(--kh-shadow-print);
    background: white;
  }
  .people summary {
    cursor: pointer;
    color: var(--kh-text-accent);
    padding-block: 12px;
    font-weight: 700;
    line-height: 1.35;
  }
  .people summary:hover {
    color: var(--kh-palette-berry);
  }
  .people details p {
    margin: 0 0 12px;
  }

  .people figure:first-of-type > img {
    object-view-box: inset(4% 35% 31% 0);
  }
  .people figure:last-child > img {
    object-fit: cover;
  }
  .people strong,
  .recovery figcaption,
  .thanks {
    display: block;
    text-align: center;
    color: var(--kh-text-accent);
    font: 600 25px/1.2 var(--kh-family-hand);
  }
  .people strong {
    margin: 18px 0 8px;
  }
  blockquote {
    margin: 20px 0;
    font: italic clamp(23px, 2.1vw, 30px)/1.32 var(--kh-family-display);
    color: var(--kh-text-accent);
  }
  cite {
    display: block;
    font: 600 24px/1.3 var(--kh-family-hand);
  }
  .journal {
    background: var(--kh-palette-petal);
    border-radius: 24px;
    padding: clamp(20px, 4vw, 48px);
  }
  .recovery {
    background: none;
    border: none;
    box-shadow: none;
    padding: 0;
    display: grid;
    grid-template-columns: minmax(160px, 24%) 1fr;
    align-items: center;
    gap: 7%;
    max-width: 900px;
    margin: 0 auto;
  }
  .recovery img {
    aspect-ratio: 1;
    object-position: 50% 30%;
  }
  .recovery figcaption {
    background: white;
    padding: 5px 0;
    font-size: 21px;
  }
  .closing {
    margin: 32px auto 18px;
  }
  .perch {
    height: 80px;
    display: grid;
    place-items: center;
  }
  .keepsake {
    rotate: -12deg;
    color: var(--kh-text-accent);
  }
  .closing .intro-links {
    justify-content: center;
  }
  :global(.home .read) a {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
  }
  .intro-links a {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 44px;
  }
  .intro-links .action {
    text-align: center;
  }
  .thanks {
    margin-bottom: 10px;
    font-size: 21px;
  }
  @media (max-width: 1020px) {
    .people {
      grid-template-columns: 1fr 1fr;
      gap: 28px 6%;
    }
    .people > div {
      grid-column: 1/-1;
      max-width: 62ch;
    }
  }
  @media (max-width: 620px) {
    .people,
    .recovery {
      grid-template-columns: 1fr;
      gap: 26px;
    }
    .people figure {
      max-width: 340px;
      margin: 0 auto;
    }
    .people figure > img {
      width: 86%;
      margin: auto;
    }
    .recovery figure {
      width: 170px;
      margin: 0 auto;
    }
    .closing {
      margin: 18px auto 12px;
    }
    .intro-links {
      justify-content: center;
    }
  }
  .points > div:nth-child(2) span {
    background: var(--kh-palette-petal);
    rotate: 7deg;
  }
  .points > div:last-child span {
    background: var(--kh-surface-deck-left);
    rotate: -7deg;
  }
  .points {
    display: grid;
    margin-top: 36px;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 3%;
  }
  .points > div {
    display: flex;
    gap: 14px;
  }
  .points h3 {
    font-size: clamp(19px, 1.6vw, 23px);
    line-height: 1.2;
    text-wrap: balance;
    margin-bottom: 6px;
  }
  .points p {
    text-wrap: pretty;
  }
  .points span {
    display: grid;
    place-items: center;
    flex: none;
    width: 56px;
    height: 55px;
    border-radius: 49% 56% 44% 60%;
    background: var(--kh-palette-cream);
    color: var(--kh-text-accent);
  }
  h3,
  .points p {
    margin: 0 0 6px;
  }
  .more {
    gap: 8px 24px;
    justify-content: start;
    margin-top: 20px;
  }
  a:not(.action, .catalogue) {
    color: var(--kh-text-accent);
  }
  .more img {
    width: 38px;
    height: 38px;
    object-fit: cover;
    border-radius: 50%;
    margin-right: 6px;
  }
  @media (min-width: 1151px) and (max-height: 940px) {
    .current {
      padding: var(--kh-space-8) 3%;
    }
    .target {
      align-self: start;
    }
  }
  @media (max-width: 1150px) {
    .current {
      grid-template-columns: 26% auto;
      row-gap: 12px;
    }
    .target {
      grid-column: 1/-1;
    }
  }
  @media (min-width: 761px) and (max-width: 1020px) {
    .intro {
      grid-template-columns: 47% 1fr;
      gap: 4%;
      padding: 24px;
    }
    .points > div {
      flex-direction: column;
    }
  }
  @media (max-width: 760px) {
    .intro {
      grid-template-columns: 1fr;
      gap: 18px;
      padding: 18px 6%;
      max-width: 500px;
      margin-inline: auto;
    }
    @media (prefers-reduced-motion: no-preference) {
      .interactive-paper :global(#deck) {
        margin-bottom: 60px;
      }
    }

    .points span {
      width: 48px;
      height: 48px;
    }
    .current {
      display: block;
      padding: 18px;
    }
    figure {
      margin: 4px 5px 20px;
    }
    .target {
      margin-top: 18px;
    }
    .mission {
      margin: 58px 0 0;
    }
    .points {
      grid-template-columns: auto;
      gap: 20px;
    }
  }
  .interactive-paper :global(.identity) {
    display: block;
    color: #506348;
    letter-spacing: 0.015em;
    font-weight: 700;
    font-size: clamp(12px, 1vw, 14px);
    line-height: 1.55;
    margin-bottom: 12px;
  }
  .companion-toggle {
    display: inline-flex;
    align-items: center;
    border-radius: 24px;
    position: absolute;
    bottom: 0;
    left: 50%;
    transform: translateX(-50%);
    background: transparent;
    color: #53634f;
    min-height: 44px;
    width: max-content;
    padding: 6px 12px;
    font-size: 13px;
    gap: 6px;
  }
  .companion-toggle:hover {
    background: var(--kh-palette-petal);
  }
  @media (prefers-reduced-motion: reduce), (scripting: none) {
    .companion-toggle {
      display: none;
    }
  }
  .portrait {
    display: block;
    border: 4px solid white;
    box-shadow: var(--kh-shadow-print);
    border-radius: 50%;
    object-fit: cover;
    margin: 20px auto;
  }
  .closing .intro-links {
    flex-direction: column;
    gap: 10px;
  }
  .alternatives {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0 24px;
  }
  .results {
    display: inline-flex;
    align-items: center;
    margin-top: 8px;
    min-height: 44px;
  }
  .mission h2 em {
    position: relative;
  }
  .mission h2 em::after {
    content: '';
    position: absolute;
    inset: auto 0 3% 0;
    height: 6%;
    border-top: 2px solid currentColor;
    border-radius: 50%;
    transform: rotate(-2deg);
    opacity: 0.54;
  }
  .people summary {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    list-style: none;
  }
  .people summary::-webkit-details-marker {
    display: none;
  }
  .people summary span {
    font: 400 25px/1 var(--kh-family-display);
  }
  .people details img {
    aspect-ratio: 5/4;
    object-fit: contain;
  }
  .people details[open] summary span {
    transform: rotate(45deg);
  }
  .people details > div {
    overflow: hidden;
  }
  @media (max-width: 760px) {
    .interactive-paper :global(.identity) {
      margin-bottom: 7px;
    }
  }
</style>
