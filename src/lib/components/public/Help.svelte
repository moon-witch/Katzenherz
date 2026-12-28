<script lang="ts">
  import { priceText } from '$lib/giving'
  import { page } from '$app/state'
  import type { Snippet } from 'svelte'
  import type { Locale } from '$lib/i18n'
  import { routePrefix } from '$lib/routePrefix'
  import { association } from '$lib/association'
  import { helpCopy } from '$lib/helpCopy'
  import { homeCopy } from '$lib/homeCopy'
  import { journal } from '$lib/homeJournal'
  import { giving } from '$lib/giving'
  import { helpFaq, isLegacyHelpAnswer } from '$lib/helpFaq'
  import Icon from '$lib/Icon.svelte'
  import PageIntro from '../common/PageIntro.svelte'
  import { jumpToSection } from '$lib/motion/scroll'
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
  const intro = $derived(
    copy[1] === association[language].helfen[1] ||
      copy[1] ===
        'Mit deiner Hilfe füllen wir Näpfchen, bezahlen Tierarztbesuche und ermöglichen Kastrationen. Auch kleine Beiträge helfen.'
      ? helpCopy[language].intro
      : copy[1],
  )
  const options = $derived([
    { path: 'patenschaft', photo: 'amber', icon: 'heart', title: site.offers[0], cta: t.pick },
    { path: 'spenden', photo: 'jaron', icon: 'bowl', title: site.offers[4], cta: g.donate },
    { path: 'schenken', photo: 'cali', icon: 'gift', title: t.giftTitle, cta: t.gift },
  ] as const)
  // Keep edited regional content while replacing the original imported answer.
  const customImpact = $derived(
    copy[3] && copy[3] !== association[language].helfen[3] && !isLegacyHelpAnswer(copy[3]),
  )
  const faq = $derived(
    Object.entries(helpFaq[l]).map(([key, [question, ...paragraphs]]) =>
      key === 'impact' && customImpact
        ? { key, question: copy[2], paragraphs: copy[3].split(/\n\n+/), lang: language }
        : { key, question, paragraphs, lang: l },
    ),
  )
</script>

{#snippet title(parts: string[])}
  <h2>{parts[0]} <em>{parts[1]}</em></h2>
{/snippet}
<div
  class="help"
  {@attach pressFeedback}
  {@attach reveal('.tiles a,.shared,.fund,.questions h2,.closing')}
>
  <div class="opening">
    <div>
      <PageIntro fields={[copy[0], intro]} {language} locale={l} />
      <a class="jump" href="#hilfe" onclick={jumpToSection}
        >{t.jump}<Icon name="arrow" size={19} /></a
      >
    </div>
    <figure class="printout">
      <img src="/photos/dora-aizac.webp" alt={journal[l].dora} />
      <figcaption>Dora &amp; Aizac <Icon name="heart" size={20} /></figcaption>
    </figure>
  </div>
  <section id="hilfe" tabindex="-1">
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
            <div class="option-title">
              <h3>{option.title}</h3>
              <strong>{priceText(t.terms[i], page.data.currency)}</strong>
            </div>
            <div class="details">
              <p>{t.benefits[i].impact}</p>
              <p>{t.benefits[i].experience}</p>
              {#if t.benefits[i].more}<p>{t.benefits[i].more}</p>{/if}
            </div>
            <span class="go">{option.cta} <Icon name="arrow" size={18} /></span>
          </div>
        </a>
      {/each}
    </div>
    <div class="teaming">
      <Icon name="bowl" size={36} />
      <div>
        <h3>{t.teaming[0]}</h3>
        <p>{t.teaming[1]}</p>
      </div>
      <a href="https://www.teaming.net/katzenherz" target="_blank" rel="noopener noreferrer"
        >{t.teaming[2]} <Icon name="arrow" size={18} /></a
      >
    </div>
  </section>
  <section class="shared">
    <img src="/photos/peristeri.webp" loading="lazy" alt={t.shared.photo} />
    <div>
      {@render title(t.shared.title)}
      <p>{t.shared.story}</p>
      <p>{t.shared.support}</p>
      <div class="places">
        {#each ['peristeri', 'chania'] as const as area (area)}
          <a href={base + '/arbeit/' + area}>
            {site[area][0]}
            <Icon name="arrow" size={17} />
          </a>
        {/each}
      </div>
    </div>
  </section>
  {@render projects?.()}
  <section class="questions">
    {@render title(t.questions)}
    {#each faq as { key, question, paragraphs, lang } (key)}
      <details name="help-faq" {lang}>
        <summary>{question}<span class="plus" aria-hidden="true"></span></summary>
        <div>
          {#each paragraphs as text, i (i)}
            <p>{priceText(text, page.data.currency)}</p>
          {/each}
          {#if key === 'transfer' || key === 'adoption'}<a href={base + '/kontakt'}
              >{t.write} <Icon name="arrow" size={18} /></a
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
  .teaming {
    display: flex;
    align-items: center;
    gap: var(--gap);
    padding: clamp(20px, 3vw, 36px);
    margin-top: var(--gap);
    background: var(--kh-palette-postcard);
    border-radius: var(--round);
  }
  .teaming > :global(svg) {
    flex: none;
    color: var(--red);
  }
  .teaming a {
    display: inline-flex;
    align-items: center;
    font-weight: 800;
    margin-left: auto;
    max-width: 22ch;
    flex-shrink: 0;
    text-decoration: underline;
    text-underline-offset: 4px;
  }
  .teaming a :global(svg) {
    flex: none;
    transform: rotate(-45deg);
  }
  @media (max-width: 760px) {
    .teaming {
      flex-direction: column;
      align-items: start;
      gap: 12px;
    }
    .teaming a {
      max-width: 100%;
      margin: 0;
    }
  }

  .help {
    --gap: clamp(16px, 2.1vw, 30px);
    --round: clamp(20px, 2.4vw, 32px);
    --red: var(--kh-text-accent);
    --breath: clamp(48px, 6vw, 82px);
    font-size: var(--kh-size-body);
  }
  section {
    margin-top: var(--breath);
    scroll-margin-top: 16px;
  }
  h2 {
    font-size: var(--kh-size-section);
    text-align: center;
    text-wrap: balance;
    margin: 0 0 var(--gap);
  }
  em {
    font-size: var(--kh-size-accent);
  }
  em:lang(el),
  figcaption:lang(el) {
    font-family: var(--kh-family-accent-el);
    font-size: 1em;
  }
  h3 {
    font: 400 var(--kh-size-card)/1.16 var(--kh-family-display);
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
    font: 600 var(--kh-size-entry)/1.05 var(--kh-family-hand);
  }
  figcaption :global(svg) {
    color: var(--red);
    rotate: 10deg;
  }
  .tiles {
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
  .details {
    margin: 12px 0 20px;
    text-wrap: pretty;
  }
  .details p + p {
    margin-top: 10px;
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
  .shared {
    display: grid;
    grid-template-columns: minmax(0, 0.6fr) minmax(0, 1fr);
    gap: clamp(32px, 5vw, 72px);
    align-items: center;
    background: var(--kh-palette-mist);
    padding: clamp(32px, 4vw, 60px);
    border-radius: var(--round);
  }
  .shared img {
    aspect-ratio: 1;
    border: 7px solid white;
    box-shadow: var(--kh-shadow-print);
    rotate: -3deg;
  }
  .shared h2 {
    text-align: left;
    margin-bottom: 16px;
  }
  .shared h2 em {
    display: block;
  }
  .shared p + p {
    margin-top: 12px;
  }
  .places {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0 18px;
    margin-top: 16px;
  }
  .places a {
    min-height: 44px;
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
    font-size: var(--kh-size-lead);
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
    font-size: var(--kh-size-body);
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
    .go {
      padding-inline: 10px;
    }
    .portrait img {
      aspect-ratio: 1.32;
    }
  }
  @media (min-width: 741px) and (max-width: 980px) {
    .tiles {
      grid-template-columns: 1fr;
    }
    .tiles a {
      display: grid;
      grid-template-columns: 27% 1fr;
      gap: 20px;
      align-items: start;
      padding: 22px;
    }
    .portrait img {
      aspect-ratio: 0.86;
    }
    .words {
      padding: 0;
    }
    .go {
      padding-inline: 18px;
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
      font-size: var(--kh-size-heading);
      padding: 6px;
    }
    .opening :global(h1) {
      font-size: var(--kh-size-page);
      margin-bottom: 10px;
    }
    .opening :global(p) {
      margin-bottom: 4px;
    }
    .tiles {
      grid-template-columns: minmax(0, 1fr);
    }
    .tiles a {
      display: grid;
      grid-template-columns: min(29%, 108px) minmax(0, 1fr);
      align-items: center;
      gap: 14px;
    }
    .portrait img {
      aspect-ratio: 1;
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
      display: contents;
    }
    .words h3 {
      font-size: var(--kh-size-entry);
    }
    .details,
    .go {
      grid-column: 1 / -1;
    }
    .details {
      margin: 8px 4px 2px;
    }
    .go {
      font-size: var(--kh-size-label);
      line-height: 1.25;
    }
    .shared {
      grid-template-columns: minmax(0, 1fr);
      gap: 24px;
      padding: 26px 20px 14px;
    }
    .shared img {
      width: min(94%, 320px);
      aspect-ratio: 1.55;
      justify-self: center;
      border-width: 5px;
      object-position: center 57%;
    }
    .shared h2 {
      text-align: center;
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
