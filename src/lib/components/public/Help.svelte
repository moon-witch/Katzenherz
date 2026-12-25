<script lang="ts">
  import type { Snippet } from 'svelte'
  import type { Locale } from '$lib/i18n'
  import { routePrefix } from '$lib/routePrefix'
  import { association } from '$lib/association'
  import { careCounts, helpCopy } from '$lib/helpCopy'
  import { homeCopy } from '$lib/homeCopy'
  import { journal } from '$lib/homeJournal'
  import { giving } from '$lib/giving'
  import { journey } from '$lib/journey'
  import { mission } from '$lib/mission'
  import { impact } from '$lib/impact'
  import Icon from '$lib/Icon.svelte'
  import PageIntro from '../common/PageIntro.svelte'
  import { reveal } from '$lib/motion/reveal'
  import { pressFeedback } from '$lib/motion/press'
  import '$lib/motion/help.css'

  let {
    locale: l,
    language,
    copy,
    projects,
  }: { locale: Locale; language: Locale; copy: string[]; projects?: Snippet } = $props()
  const base = $derived(routePrefix())
  const t = $derived(helpCopy[l])
  const h = $derived(homeCopy[l])
  const site = $derived(association[l])
  const g = $derived(giving[l])
  const j = $derived(journey[l])
  const intro = $derived(
    copy[1] === association[language].helfen[1] ||
      copy[1] ===
        'Mit deiner Hilfe füllen wir Näpfchen, bezahlen Tierarztbesuche und ermöglichen Kastrationen. Auch kleine Beiträge helfen.'
      ? helpCopy[language].intro
      : copy[1],
  )
  const options = $derived([
    { path: 'katzen', photo: 'amber', icon: 'heart', title: site.offers[0], cta: t.pick },
    { path: 'spenden', photo: 'jaron', icon: 'bowl', title: site.offers[4], cta: g.donate },
    { path: 'schenken', photo: 'cali', icon: 'gift', title: site.offers[2], cta: t.gift },
  ] as const)
  const icons = ['bowl', 'care', 'paw'] as const
  const faq = $derived([
    association[l].helfen.slice(2),
    site.faq.slice(0, 2),
    [t.guest, g.intro],
    [copy[2] === association[language].helfen[2] ? t.money : copy[2], impact[l].together],
    [t.updates, journal[l].promise],
    [t.present, t.signIn + ' ' + j.terms],
    site.faq.slice(2),
  ])
</script>

{#snippet title(parts: string[])}
  <h2>{parts[0]} <em>{parts[1]}</em></h2>
{/snippet}
<div
  class="help"
  {@attach pressFeedback}
  {@attach reveal('.opening,.tiles a,.point,.people,.fund,.questions h2,.closing')}
>
  <div class="opening">
    <div>
      <PageIntro fields={[copy[0], intro]} {language} locale={l} />
      <a class="jump" href="#hilfe">{t.jump}<Icon name="arrow" size={19} /></a>
    </div>
    <figure class="printout">
      <img src="/photos/dora-aizac.webp" alt={journal[l].dora} />
      <figcaption>Dora &amp; Aizac <Icon name="heart" size={20} /></figcaption>
    </figure>
  </div>
  <section id="hilfe">
    {@render title(t.choose)}
    <div class="tiles">
      {#each options as option, i (option.path)}
        <a href={base + '/' + option.path}>
          <div class="portrait">
            <img src={'/photos/' + option.photo + '.webp'} alt="" /><span class="seal"
              ><Icon name={option.icon} size={25} /></span
            >
          </div>
          <div class="words">
            <h3>{option.title}</h3>
            <strong>{t.terms[i]}</strong>
            <p>{t.benefits[i]}</p>
            <span class="go">{option.cta} <Icon name="arrow" size={18} /></span>
          </div>
        </a>
      {/each}
    </div>
  </section>
  <section class="effect">
    {@render title(t.effect)}
    <div class="points">
      {#each [mission[l].items[0], t.vet, t.prevent] as point, i (point[0])}
        <div class="point">
          <span class="seal"><Icon name={icons[i]} size={30} /></span>
          <div>
            <h3>{point[0]}</h3>
            <p>{point[1]}</p>
          </div>
        </div>
      {/each}
    </div>
    <div class="people">
      {#each ['chania', 'peristeri'] as area, i (area)}
        <a href={base + '/arbeit/' + area}>
          <img
            src={i ? '/photos/peristeri.webp' : '/photos/piroska-tabby.jpg'}
            loading="lazy"
            alt={i ? '' : journal[l].piroska}
          />
          <div>
            <strong>{t.approx} {careCounts[i]} {t.cats}</strong>
            <p>{t.carers[i]}</p>
            <span
              >{i ? 'Dora' : 'Piroska'} · {i ? 'Peristeri' : 'Chania'}
              <Icon name="arrow" size={17} /></span
            >
          </div>
        </a>
      {/each}
    </div>
  </section>
  {@render projects?.()}
  <section class="questions">
    {@render title(t.questions)}
    {#each faq as row, i (i)}
      <details>
        <summary>{row[0]}<span class="plus" aria-hidden="true"></span></summary>
        <div>
          <p>{row[1]}</p>
          {#if i === 3 && copy[3] !== association[language].helfen[3]}<p lang={language}>
              {copy[3]}
            </p>{/if}
          {#if i === faq.length - 1}<a href={base + '/kontakt'}
              >{site.nav.kontakt} <Icon name="arrow" size={18} /></a
            >{/if}
        </div>
      </details>
    {/each}
    <p class="contact">
      {t.contact} <a href={base + '/kontakt'}>{t.write}<Icon name="arrow" size={18} /></a>
    </p>
  </section>
  <section class="closing">
    <figure class="printout">
      <img loading="lazy" src="/photos/bandito.webp" alt="Bandito" />
      <figcaption>Bandito <Icon name="heart" size={18} /></figcaption>
    </figure>
    <div>
      {@render title(h.title)}
      <p>{h.invitation}</p>
      <div class="actions">
        <a class="action" href={base + '/katzen'}>{h.meet}</a><a href={base + '/spenden'}
          >{h.once}<Icon name="arrow" size={18} /></a
        >
      </div>
    </div>
  </section>
</div>

<style>
  .help {
    --gap: clamp(16px, 2.1vw, 30px);
    --round: clamp(20px, 2.4vw, 32px);
    --red: var(--kh-text-accent);
    --breath: clamp(48px, 6vw, 82px);
    font-size: 1rem;
  }
  section {
    margin-top: var(--breath);
    scroll-margin-top: 16px;
  }
  h2 {
    font-size: clamp(30px, 3.2vw, 44px);
    text-align: center;
    text-wrap: balance;
    margin: 0 0 var(--gap);
  }
  em {
    font-size: 1.13em;
  }
  em:lang(el),
  figcaption:lang(el) {
    font-family: var(--kh-family-accent-el);
    font-size: 1em;
  }
  h3 {
    font: 400 clamp(24px, 2.15vw, 32px)/1.16 var(--kh-family-display);
    letter-spacing: -0.03em;
    margin: 0 0 7px;
  }
  p {
    font-weight: var(--kh-weight-body);
    margin: 0;
    line-height: 1.55;
  }
  a {
    gap: 9px;
  }
  a:not(.action) {
    color: var(--red);
  }
  a:hover {
    text-decoration: none;
  }
  img {
    width: 100%;
    display: block;
    object-fit: cover;
  }
  .opening,
  .closing {
    display: grid;
    align-items: center;
    background: var(--kh-palette-postcard);
    border-radius: var(--round);
    grid-template-columns: 1.5fr 1fr;
    gap: 7%;
    padding: clamp(28px, 3vw, 46px) 7%;
  }
  .opening :global(p) {
    margin: 0 0 10px;
  }
  .jump :global(svg) {
    rotate: 90deg;
  }
  .printout {
    background: white;
    position: relative;
    rotate: 4deg;
    border-radius: 6px;
    max-width: 348px;
    width: 96%;
    margin: auto;
    box-shadow: var(--kh-shadow-print);
    padding: 10px 10px 0;
  }
  .printout:before {
    content: '';
    position: absolute;
    top: -11px;
    left: 34%;
    width: 31%;
    height: 24px;
    rotate: -9deg;
    background: #e6cc9dcc;
  }
  .printout img {
    aspect-ratio: 1.36;
    object-position: 50% 46%;
  }
  figcaption {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    padding: 8px;
    font: 600 1.55rem/1.05 var(--kh-family-hand);
  }
  figcaption :global(svg) {
    color: var(--red);
    rotate: 10deg;
  }
  .tiles,
  .points {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--gap);
  }
  .tiles a {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    color: inherit;
    padding: 12px;
    border-radius: 22px;
    gap: 0;
    box-shadow: 0 5px 16px #49301509;
    background: var(--kh-palette-postcard);
  }
  .tiles a:nth-child(2) {
    background: var(--kh-palette-mist);
  }
  .tiles a:last-child {
    background: var(--kh-palette-petal);
  }
  .portrait {
    position: relative;
  }
  .portrait img {
    aspect-ratio: 1.83;
    border-radius: 14px;
    object-position: 50% 44%;
  }
  .seal {
    display: grid;
    place-items: center;
    flex: none;
    color: var(--red);
    width: 52px;
    height: 52px;
    border-radius: 49% 53% 46% 52%;
    rotate: -8deg;
    background: var(--kh-palette-petal);
  }
  .portrait .seal {
    position: absolute;
    bottom: -18px;
    right: 13px;
    background: var(--kh-palette-print);
    box-shadow: 0 2px 6px #49301510;
  }
  .words {
    display: flex;
    flex: 1;
    align-items: start;
    flex-direction: column;
    padding: 26px clamp(4px, 1vw, 16px) 14px;
  }
  .words strong {
    color: var(--red);
  }
  .words p {
    margin: 8px 0 18px;
  }
  .go {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 46px;
    padding: 9px 18px;
    gap: 8px;
    text-align: center;
    border-radius: 32px;
    background: var(--kh-palette-print);
    color: var(--red);
    margin-top: auto;
  }
  .tiles a:first-child .go,
  .action {
    background: var(--red);
    color: white;
  }
  .tiles a:hover .go,
  .action:hover {
    background: var(--kh-palette-berry);
    color: white;
  }
  .point {
    display: flex;
    gap: 15px;
  }
  .point:nth-child(2) .seal {
    background: var(--kh-palette-mist);
    rotate: 5deg;
  }
  .point:last-child .seal {
    background: var(--kh-palette-cream);
  }
  .point h3 {
    font-size: clamp(22px, 1.9vw, 28px);
  }
  .people {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--gap);
    margin-top: 34px;
    background: var(--kh-palette-mist);
    padding: clamp(22px, 3.2vw, 48px);
    border-radius: var(--round);
  }
  .people a {
    color: inherit;
    gap: clamp(15px, 2vw, 28px);
  }
  .people img {
    width: 32%;
    aspect-ratio: 0.86;
    border: 6px solid white;
    box-shadow: var(--kh-shadow-print);
    rotate: -4deg;
  }
  .people a:last-child img {
    rotate: 3deg;
  }
  .people strong {
    font: 600 clamp(25px, 2.3vw, 34px)/1.1 var(--kh-family-hand);
  }
  .people strong:lang(el) {
    font-family: var(--kh-family-accent-el);
  }
  .people p {
    margin-top: 5px;
  }
  .people span {
    display: flex;
    gap: 8px;
    align-items: center;
    margin-top: 12px;
    color: var(--red);
  }
  .questions {
    max-width: 780px;
    margin-inline: auto;
  }
  details {
    border-radius: 16px;
    background: var(--kh-palette-postcard);
    padding: 0 20px;
    margin-top: 10px;
  }
  summary {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    min-height: 58px;
    padding: 12px 0;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  summary:hover,
  .contact a:hover,
  details a:hover,
  .jump:hover {
    color: var(--kh-palette-berry);
  }
  .plus {
    position: relative;
    width: 18px;
    height: 18px;
    flex: none;
    color: var(--red);
  }
  .plus:before,
  .plus:after {
    content: '';
    position: absolute;
    inset: 8px 0;
    background: currentColor;
    border-radius: 2px;
  }
  .plus:after {
    transform: rotate(90deg);
  }
  details[open] .plus:after {
    transform: rotate(0);
  }
  details div {
    padding: 0 24px 18px 0;
  }
  details p + p {
    margin-top: 8px;
  }
  .contact {
    text-align: center;
    margin-top: 18px;
  }
  .contact a {
    margin-left: 6px;
  }
  .closing {
    grid-template-columns: 1fr 2.5fr;
    background: var(--kh-palette-petal);
    font-size: 1.1rem;
  }
  .closing p {
    max-width: 54ch;
  }
  .closing h2 {
    text-align: left;
    margin-bottom: 12px;
  }
  .closing .printout {
    rotate: -4deg;
  }
  .closing img {
    aspect-ratio: 1.18;
  }
  .actions {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px 22px;
    margin-top: 20px;
    font-size: 1rem;
  }
  .action {
    width: auto;
    padding-inline: 24px;
  }
  @media (max-width: 980px) {
    .opening,
    .closing {
      padding: 32px 5%;
      gap: 5%;
    }
    .point {
      display: block;
    }
    .point .seal {
      margin-bottom: 14px;
    }
    .people {
      grid-template-columns: 1fr;
      gap: 25px;
    }
    .people img {
      width: 110px;
    }
    .go {
      padding-inline: 10px;
    }
    .portrait img {
      aspect-ratio: 1.32;
    }
  }
  @media (max-width: 740px) {
    .opening,
    .closing {
      grid-template-columns: minmax(0, 1fr);
      gap: 22px;
      padding: 25px 20px;
    }
    .opening .printout {
      grid-row: 1;
      max-width: 214px;
      padding: 7px 7px 0;
    }
    .printout:before {
      height: 18px;
      top: -8px;
    }
    figcaption {
      font-size: 1.25rem;
      padding: 6px;
    }
    .opening :global(h1) {
      font-size: clamp(32px, 8.9vw, 42px);
      margin-bottom: 10px;
    }
    .opening :global(p) {
      margin-bottom: 4px;
    }
    .tiles,
    .points {
      grid-template-columns: minmax(0, 1fr);
    }
    .tiles a {
      display: grid;
      grid-template-columns: 29% minmax(0, 1fr);
      align-items: start;
      gap: 14px;
    }
    .portrait img {
      aspect-ratio: 0.85;
    }
    .portrait .seal {
      width: 39px;
      height: 39px;
      bottom: -14px;
      right: 6px;
    }
    .portrait .seal :global(svg) {
      width: 21px;
    }
    .words {
      padding: 4px 0;
    }
    .words h3 {
      font-size: 23px;
    }
    .words p {
      margin: 5px 0 10px;
    }
    .go {
      font-size: 0.94rem;
      line-height: 1.25;
    }
    .point {
      display: flex;
    }
    .people {
      padding: 20px 15px;
    }
    .people img {
      width: 27%;
      border-width: 4px;
    }
    .people a {
      align-items: flex-start;
    }
    .people strong {
      font-size: 23px;
    }
    .closing,
    .closing h2 {
      text-align: center;
    }
    .closing .printout {
      max-width: 172px;
    }
    .actions {
      justify-content: center;
    }
    details {
      padding: 0 15px;
    }
  }
  @media (max-width: 370px) {
    .tiles a {
      grid-template-columns: 25% minmax(0, 1fr);
      gap: 10px;
    }
    .go {
      padding-inline: 8px;
    }
  }
</style>
