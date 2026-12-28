<script lang="ts">
  import SearchHead from '$lib/SearchHead.svelte'
  import Icon from '$lib/Icon.svelte'
  import RollingNumber from '$lib/motion/RollingNumber.svelte'
  import { journal } from '$lib/homeJournal'
  import { review } from '$lib/review2026'
  import { pressFeedback } from '$lib/motion/press'
  let { data } = $props()
  const t = $derived(review[data.locale])
  const photo = '/photos/piroska-tabby.jpg'
  const alt = $derived(journal[data.locale].piroska)
</script>

<SearchHead heading={t.title + ' · ' + t.place} body={t.intro} {photo} {alt} />
{#snippet stat(prefix: string, value: number, label: string)}
  <p>
    <span class="qualifier">{prefix}</span> <strong><RollingNumber {value} /></strong>
    <span>{label}</span>
  </p>
{/snippet}
<article class="review" {@attach pressFeedback}>
  <div class="intro">
    <div>
      <span class="ink">{t.title}</span>
      <h1>{t.heading}</h1>
    </div>
    <figure>
      <div class="portraits">
        <img src={photo} {alt} />
        <img src="/photos/dora-aizac.webp" alt={journal[data.locale].dora} />
      </div>
      <figcaption class="ink">{t.place} <Icon name="heart" size={16} /></figcaption>
    </figure>
    <p>{t.intro}</p>
  </div>
  <div class="numbers">
    <p class="lead">
      <strong
        ><span class="ink">{t.around}</span>
        <RollingNumber value={200} />
        <svg aria-hidden="true" viewBox="0 0 200 16" fill="none">
          <path
            d="M4 13Q74 -2 196 6Q142 5 88 13"
            stroke="currentColor"
            stroke-width="4"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </strong>
      <span>{t.cats}</span>
    </p>
    <div class="milestones">
      {@render stat(t.around, 80, t.operations)}
      {@render stat(t.almost, 25, t.homes)}
      {@render stat(t.over, 110, t.sponsors)}
    </div>
    <div class="food">
      {@render stat(t.over, 3, t.dry)}
      <Icon name="bowl" size={28} />
      {@render stat(t.over, 1, t.wet)}
      <small>{t.note}</small>
    </div>
  </div>
  <footer>
    <p><RollingNumber value={2} /> {t.women} · <RollingNumber value={365} /> {t.days}</p>
    <div class="ink">{t.thanks}</div>
    <a class="action" href={data.prefix + '/helfen#hilfe'}
      >{t.help} <Icon name="heart" size={18} /></a
    >
  </footer>
</article>

<style>
  :global(main:has(> .review)) {
    padding-block: clamp(6px, 1vh, 16px);
  }
  article {
    --accent: var(--kh-text-accent);
    --space: clamp(12px, 2vh, 24px);
    --type: clamp(16px, 2vh, 20px);
    position: relative;
    display: grid;
    grid-template-columns: 37% 1fr;
    gap: var(--space) 3%;
    max-width: 1200px;
    margin: auto;
    padding: clamp(10px, 1.5vh, 20px);
    text-wrap: balance;
    font-size: var(--type);
    line-height: 1.32;
  }
  p,
  figure {
    margin: 0;
  }
  .ink {
    color: var(--accent);
    font: 600 clamp(24px, 3.3vh, 36px)/1.08 var(--kh-family-hand);
  }
  .ink:lang(el) {
    font: italic 1.15em/1.1 var(--kh-family-accent-el);
  }
  .intro {
    background: var(--kh-surface-deck);
    border-radius: 24px;
    display: grid;
    align-content: center;
    justify-items: center;
    text-align: center;
    gap: var(--space);
    padding: var(--space) 6%;
  }
  h1 {
    font-size: clamp(30px, min(3.2vw, 4.6vh), 48px);
    line-height: 1.03;
    letter-spacing: -0.04em;
    margin: 6px 0 0;
  }
  figure {
    position: relative;
    width: clamp(150px, 22vh, 255px);
    transform: rotate(-3deg);
    background: white;
    padding: 7px;
    box-shadow: var(--kh-shadow-print);
    border-radius: 8px;
  }
  figure::before {
    content: '';
    position: absolute;
    top: -5px;
    left: 30%;
    width: 40%;
    height: 14px;
    transform: rotate(6deg);
    background: #e8c79999;
  }
  .portraits {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 3px;
    aspect-ratio: 1;
    grid-template-rows: minmax(0, 1fr);
  }
  img {
    display: block;
    width: 100%;
    height: 100%;
    min-height: 0;
    object-position: 28% center;
    object-fit: cover;
    border-radius: 4px;
  }
  img + img {
    object-position: 84% center;
  }
  figcaption.ink {
    font-size: 18px;
    margin-top: 5px;
  }
  figcaption :global(svg) {
    vertical-align: middle;
    transform: rotate(12deg);
  }
  .numbers {
    display: grid;
    align-items: center;
    margin-right: 3%;
    text-align: center;
    gap: var(--space);
  }
  .lead {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6%;
    text-align: left;
    font: 400 clamp(26px, min(2.6vw, 4vh), 42px)/1.08 var(--kh-family-display);
    letter-spacing: -0.025em;
  }
  .lead > span {
    max-width: 15ch;
  }
  strong {
    white-space: nowrap;
    font: 800 clamp(44px, 7vh, 86px)/1 var(--kh-family-body);
  }
  .lead strong {
    position: relative;
    flex: none;
    font-size: clamp(84px, min(10vw, 14vh), 144px);
    color: var(--accent);
    margin-bottom: 0.09em;
  }
  .lead .ink {
    display: block;
    margin-bottom: -0.36em;
    transform: rotate(-6deg);
    letter-spacing: normal;
  }
  .lead .ink:lang(el) {
    font-size: 0.23em;
  }
  .lead svg {
    position: absolute;
    bottom: -0.02em;
    left: 0;
    width: 100%;
    color: #eaa995;
  }
  .milestones {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    align-content: center;
    border-top: 1px solid var(--kh-palette-blush);
    padding-top: var(--space);
    align-self: stretch;
  }
  .milestones p {
    padding-inline: 6%;
    font-weight: 700;
    line-height: 1.2;
  }
  .milestones p + p {
    border-left: 1px solid var(--kh-palette-blush);
  }
  .milestones strong {
    display: block;
  }
  .qualifier {
    font-size: 0.9em;
    font-weight: 650;
    color: var(--kh-palette-fern);
  }
  .milestones p:last-child strong {
    color: var(--accent);
  }
  .food {
    display: grid;
    align-items: center;
    grid-template-columns: 1fr auto 1fr;
    padding: var(--space) 2%;
    background: var(--kh-palette-mist);
    border-radius: 18px;
    row-gap: 8px;
  }
  .food p {
    font-weight: 750;
    line-height: 1.16;
  }
  .food strong {
    font-size: 1.85em;
    vertical-align: middle;
  }
  .food :global(svg) {
    color: var(--kh-palette-fern);
  }
  small {
    grid-column: 1/-1;
    color: var(--kh-palette-fern);
    font-size: max(0.78em, 13px);
  }
  footer {
    grid-column: 1/-1;
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    gap: 4px 14px;
    padding: var(--space) 3%;
    background: var(--kh-palette-petal);
    border-radius: 22px;
  }
  footer p {
    font: 400 clamp(22px, 3vh, 32px)/1.2 var(--kh-family-display);
  }
  footer p :global(.number) {
    font-family: var(--kh-family-body);
    font-weight: 850;
    color: var(--accent);
  }
  footer .action {
    grid-area: 1/2/3/3;
    width: fit-content;
    gap: 9px;
    padding-inline: 24px;
  }
  @media (min-width: 1000px) and (max-height: 820px) {
    article {
      --space: 11px;
    }
    .intro {
      padding-inline: 4%;
    }
    figure {
      width: clamp(134px, 19vh, 156px);
    }
    h1 {
      font-size: 30px;
    }
  }
  @media (max-width: 999px) {
    article {
      grid-template-columns: 1fr;
      --space: clamp(12px, 1.8vh, 22px);
      --type: clamp(16px, 2.1vw, 18px);
    }
    .intro {
      grid-template-columns: 1fr 30%;
      text-align: left;
      justify-items: start;
      align-items: center;
      justify-content: space-between;
      padding: var(--space) 5%;
      column-gap: 4%;
      row-gap: 10px;
    }
    h1 {
      font-size: clamp(26px, 4.5vw, 36px);
    }
    figure {
      width: min(100%, 165px);
      grid-area: 1/2/3/3;
      justify-self: center;
    }
    .numbers {
      margin: 0;
    }
    .lead strong {
      font-size: clamp(62px, 13vw, 108px);
    }
    .milestones strong {
      font-size: clamp(36px, 7vw, 58px);
    }
    footer p {
      font-size: 22px;
    }
  }
  @media (max-width: 660px) {
    article {
      --space: clamp(8px, 1.3vh, 14px);
      --type: 15px;
      padding: 0;
      box-shadow: none;
      background: none;
      border: 0;
    }
    .intro {
      padding: 12px;
      grid-template-columns: 1fr min(30%, 11vh);
      row-gap: 8px;
    }
    .ink {
      font-size: 22px;
    }
    .intro p {
      grid-column: 1/-1;
    }
    figure {
      grid-row: 1;
      padding: 4px;
    }
    figcaption.ink,
    figcaption.ink:lang(el) {
      font-size: 14px;
    }
    figcaption :global(svg) {
      display: none;
    }
    .lead {
      font-size: clamp(19px, 5.6vw, 25px);
      gap: 5%;
    }
    .milestones p {
      padding-inline: 3%;
      font-size: clamp(13px, 3.6vw, 16px);
      hyphens: manual;
    }
    .lead strong {
      font-size: clamp(48px, 15vw, 72px);
    }
    .food {
      padding: 8px 0;
      row-gap: 4px;
    }
    .food p span:last-child {
      display: block;
    }
    .food strong {
      font-size: 1.55em;
    }
    small {
      font-size: 12px;
    }
    footer {
      display: flex;
      flex-direction: column;
      text-align: center;
      padding: 10px 8px;
    }
    footer p {
      font-size: 18px;
    }
    footer .action {
      margin-top: 5px;
      min-height: 44px;
    }
  }
  @media (max-width: 660px) and (max-height: 810px) {
    article {
      --type: 14px;
      --space: 7px;
    }
    .intro {
      padding: 8px 10px;
      row-gap: 5px;
    }
    h1 {
      font-size: 23px;
      margin-top: 3px;
    }
    .intro p {
      line-height: 1.2;
    }
    .ink {
      font-size: 20px;
    }
    .milestones strong {
      font-size: 30px;
    }
    .food {
      padding-block: 5px;
    }
    footer {
      padding: 6px;
      gap: 2px;
    }
    footer p {
      font-size: 16px;
    }
    footer .action {
      margin: 0;
    }
  }
  @media (max-width: 370px) and (max-height: 750px) {
    :global(main:has(> .review)) {
      width: 95%;
      padding-top: 2px;
    }
    article {
      --space: 5px;
    }
    .lead {
      font-size: 17px;
    }
    .intro {
      padding-block: 6px;
      grid-template-columns: 1fr 64px;
      column-gap: 5px;
    }
    .intro p {
      text-wrap: pretty;
    }
    figure {
      transform: none;
      padding: 3px;
    }
    .portraits {
      aspect-ratio: 1.25;
    }
    figcaption.ink,
    figcaption.ink:lang(el) {
      margin-top: 2px;
      font-size: 12px;
    }
    .food {
      grid-template-columns: 1fr 1fr;
      font-size: 13px;
    }
    .food :global(svg) {
      display: none;
    }
    .milestones p {
      padding-inline: 1px;
    }
    small {
      line-height: 1.15;
    }
    footer {
      padding: 4px;
    }
    footer p {
      font-size: 15px;
    }
  }
</style>
