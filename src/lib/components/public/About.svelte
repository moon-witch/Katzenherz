<script lang="ts">
  import { association } from '$lib/association'
  import { team } from '$lib/team'
  import { journal } from '$lib/homeJournal'
  import { routePrefix } from '$lib/routePrefix'
  import type { Locale } from '$lib/i18n'
  import PageIntro from '../common/PageIntro.svelte'
  import Icon from '$lib/Icon.svelte'
  import { reveal } from '$lib/motion/reveal'
  import { pressFeedback } from '$lib/motion/press'
  import '$lib/motion/team.css'
  let { locale, language, copy }: { locale: Locale; language: Locale; copy: string[] } = $props()
  const text = $derived(team[locale])
  const site = $derived(association[locale])
  const base = $derived(routePrefix())
  const people = $derived([
    { name: 'Pascale', path: '/kontakt', action: site.nav.kontakt, icon: 'mail' },
    { name: 'Piroska', path: '/arbeit/chania', action: site.chania[0], icon: 'bowl' },
    { name: 'Dora', path: '/arbeit/peristeri', action: site.peristeri[0], icon: 'care' },
  ] as const)
</script>

<div class="about" {@attach reveal('.person,.invitation')} {@attach pressFeedback}>
  <div class="intro">
    <div class="montage">
      <figure class="piroska">
        <div class="crop">
          <img src="/photos/piroska-tabby.jpg" alt={journal[locale].piroska} />
        </div>
        <figcaption>Piroska</figcaption>
      </figure>
      <figure class="dora">
        <img src="/photos/dora-aizac.webp" alt={journal[locale].dora} />
        <figcaption>Dora</figcaption>
      </figure>
      <a class="letter" href="#pascale">
        <span>{text.note}</span><b>Pascale</b>
        <svg
          viewBox="0 0 96 76"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          stroke-width="2.4"
          stroke-linecap="round"
          stroke-linejoin="round"
          ><path d="M7 29 47 5l41 23v41H7z" fill="#f3c9b8" /><path
            d="M14 34V14h66v21L47 53Z"
            fill="#fffbf1"
          /><path d="M47 40C23 26 42 17 47 27c6-11 24-1 0 13" fill="currentColor" /><path
            d="m7 29 40 24 41-25M7 69l32-21m49 21L56 48"
          /></svg
        >
      </a>
    </div>
    <div>
      <PageIntro
        {locale}
        {language}
        fields={[copy[0], team[language].opening + '\n\n' + copy[1]]}
      />
      <a class="action" href={base + '#arbeit'}>{site.nav.arbeit}<Icon name="arrow" size={18} /></a>
    </div>
  </div>
  <section>
    <h2 lang={language}>{copy[2]}</h2>
    {#if copy[3] !== association[language].verein[3]}<p class="editorial" lang={language}>
        {copy[3]}
      </p>{/if}
    <div class="people">
      {#each people as person, i (person.name)}
        <article class="person" id={person.name.toLowerCase()}>
          <span class="place"><Icon name={person.icon} />{text.places[i]}</span>
          <h3>{person.name}</h3>
          <p>{text.people[i]}</p>
          <a href={base + person.path}>{person.action} <Icon name="arrow" size={17} /></a>
        </article>
      {/each}
    </div>
  </section>
  <section class="invitation">
    <Icon name="heart" size={30} />
    <h2>{text.close}</h2>
    <p>{text.thanks}</p>
    <div>
      <a class="action" href={base + '/helfen'}>{site.nav.helfen} <Icon name="arrow" size={18} /></a
      >
      <a href={base + '/aktuelles'}>{site.nav.aktuelles}</a>
    </div>
  </section>
</div>

<style>
  .about {
    display: grid;
    gap: clamp(44px, 6vw, 82px);
    grid-template-columns: minmax(0, 1fr);
  }
  .intro {
    display: grid;
    grid-template-columns: 1fr 1fr;
    align-items: center;
    gap: 6%;
    padding: clamp(28px, 4vw, 60px);
    background: var(--kh-palette-cream);
    border-radius: 34px;
  }
  .intro .action {
    width: fit-content;
  }
  .intro > div:last-child {
    grid-area: 1/1;
  }
  .intro :global(h1) {
    font-size: clamp(2.5rem, 4.7vw, 4.6rem);
  }
  .intro :global(p) {
    line-height: 1.55;
    font-size: clamp(1rem, 1.35vw, 1.18rem);
  }
  .montage {
    position: relative;
    aspect-ratio: 1;
    width: 100%;
    isolation: isolate;
    max-width: 530px;
    justify-self: center;
    container-type: inline-size;
  }
  figure,
  .letter {
    position: absolute;
    background: var(--kh-palette-print);
    padding: 2%;
    margin: 0;
    border-radius: 4%;
    box-shadow:
      0 6px 21px #5d39241a,
      0 1px 3px #55230c0d;
  }
  figure {
    width: 49%;
    text-align: center;
  }
  .piroska {
    top: 4%;
    left: 2%;
    rotate: -8deg;
  }
  .dora {
    top: 8%;
    right: 2%;
    rotate: 8deg;
  }
  .dora:before {
    content: '';
    position: absolute;
    top: -3%;
    width: 40%;
    left: 30%;
    height: 10%;
    rotate: -13deg;
    background: #dfc297c9;
  }
  img {
    display: block;
    width: 100%;
    aspect-ratio: 0.86;
    object-fit: cover;
    border-radius: 3%;
  }
  .crop {
    overflow: hidden;
    aspect-ratio: 0.86;
    border-radius: 3%;
  }
  .piroska img {
    width: 156%;
    max-width: none;
    aspect-ratio: 1;
    object-position: 0 40%;
    transform: translateY(-13%);
  }
  figcaption,
  .letter b {
    font: 600 6.3cqw/1.22 var(--kh-family-hand);
  }
  figcaption {
    padding: 3% 0;
  }
  .letter {
    left: 16%;
    bottom: 0;
    rotate: -4deg;
    background: var(--kh-palette-petal);
    display: grid;
    grid-template-columns: 1fr 27%;
    align-items: center;
    width: 65%;
    padding: 3% 5%;
    color: var(--kh-text-accent);
    gap: 0 4%;
    text-decoration: none;
    border-radius: 5% / 10%;
  }
  .letter span {
    font-size: clamp(0.72rem, 3.2cqw, 1rem);
    line-height: 1.24;
  }
  .letter svg {
    grid-area: 1/2/3/3;
    width: 100%;
    rotate: 9deg;
  }
  h2 {
    text-align: center;
    text-wrap: balance;
    font-size: clamp(1.95rem, 3.5vw, 3rem);
    margin: 0 auto 0.8em;
  }
  .editorial,
  .invitation p {
    max-width: 56ch;
    margin: 0 auto 1.65rem;
    text-align: center;
  }
  .people {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: clamp(12px, 2vw, 26px);
  }
  .person {
    display: flex;
    flex-direction: column;
    align-items: start;
    padding: clamp(20px, 2.4vw, 36px);
    background: var(--kh-palette-petal);
    border-radius: 22px;
    scroll-margin: 32px;
  }
  .person:nth-child(2) {
    background: var(--kh-palette-mist);
  }
  .person:last-child {
    background: var(--kh-palette-postcard);
  }
  .place,
  a,
  .invitation div {
    display: flex;
    align-items: center;
    gap: 9px;
  }
  .place {
    font-weight: 650;
    font-size: 0.95rem;
  }
  h3 {
    margin: 12px 0 5px;
    color: var(--kh-text-accent);
    font: 600 2.4rem/1.2 var(--kh-family-hand);
  }
  p {
    line-height: 1.65;
    margin: 0 0 22px;
  }
  .person a {
    margin-top: auto;
  }
  a:not(.action) {
    color: var(--kh-text-accent);
  }
  .invitation {
    text-align: center;
    padding: clamp(22px, 4vw, 52px);
    background: var(--kh-palette-cream);
    border-radius: 28px;
  }
  .invitation h2 {
    margin: 0.25em 0;
  }
  .invitation div {
    justify-content: center;
    flex-wrap: wrap;
    gap: 12px 24px;
  }
  .invitation :global(> svg) {
    color: var(--kh-text-accent);
    rotate: -10deg;
  }
  @media (max-width: 900px) {
    .intro {
      gap: 4%;
    }
    .people {
      grid-template-columns: 1fr;
    }
    .person {
      padding: 26px;
    }
    .person p {
      margin-bottom: 12px;
    }
  }
  @media (max-width: 720px) {
    .intro {
      grid-template-columns: minmax(0, 1fr);
      gap: 24px;
      padding: 24px 20px;
    }
    .intro > div:last-child {
      grid-area: auto;
    }
    .intro :global(h1) {
      font-size: clamp(2rem, 9vw, 2.7rem);
    }
    .montage {
      max-width: 330px;
    }
    .letter {
      width: 71%;
      left: 12%;
    }
  }
</style>
