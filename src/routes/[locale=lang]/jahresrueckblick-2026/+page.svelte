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
  <p>{prefix} <strong><RollingNumber {value} /></strong> {label}</p>
{/snippet}
<article {@attach pressFeedback}>
  <header>
    <div>
      <span class="ink">{t.title}</span>
      <h1>{t.heading}</h1>
      <p>{t.intro}</p>
    </div>
    <figure>
      <img src={photo} {alt} />
      <figcaption class="ink">{t.place} <Icon name="heart" size={22} /></figcaption>
    </figure>
  </header>
  <div class="numbers">
    <div class="lead">{@render stat(t.around, 200, t.cats)}</div>
    {@render stat(t.around, 80, t.operations)}
    {@render stat(t.almost, 25, t.homes)}
    <div class="food">
      {@render stat(t.over, 3, t.dry)}
      {@render stat(t.over, 1, t.wet)}
      <small>{t.note}</small>
    </div>
    <div class="wide">{@render stat(t.over, 110, t.sponsors)}</div>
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
  article {
    position: relative;
    max-width: 1080px;
    margin: auto;
    text-align: center;
    text-wrap: balance;
  }
  header {
    display: grid;
    grid-template-columns: 1.55fr 1fr;
    gap: 6%;
    align-items: center;
    text-align: left;
    padding: clamp(28px, 5vw, 70px);
    background: var(--kh-surface-deck);
    border-radius: 32px;
  }
  .ink {
    font: 600 clamp(26px, 3vw, 40px)/1.14 var(--kh-family-hand);
    color: var(--kh-text-accent);
  }
  .ink:lang(el) {
    font-family: var(--kh-family-accent-el);
    font-size: 1.45rem;
  }
  h1 {
    font-size: clamp(36px, 5vw, 68px);
    line-height: 1.04;
    margin: 14px 0 20px;
    letter-spacing: -0.04em;
  }
  p {
    margin: 0;
  }
  header p {
    line-height: 1.6;
    text-wrap: pretty;
  }
  figure {
    margin: 0;
    transform: rotate(3deg);
    background: white;
    padding: 10px;
    border-radius: 12px;
    box-shadow: var(--kh-shadow-print);
    text-align: center;
  }
  img {
    display: block;
    width: 100%;
    aspect-ratio: 1;
    object-fit: cover;
    border-radius: 7px;
  }
  figcaption.ink {
    font-size: 24px;
    padding: 9px 0 2px;
  }
  figcaption :global(svg) {
    vertical-align: middle;
    transform: rotate(-12deg);
  }
  .numbers,
  .food {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }
  .numbers {
    margin: 20px auto;
  }
  .numbers p {
    font-size: clamp(17px, 2vw, 24px);
    line-height: 1.28;
    font-weight: 650;
    padding: 24px 12px;
  }
  .numbers > p {
    border-top: 1px solid var(--kh-palette-blush);
  }
  .lead,
  .food,
  small,
  .wide {
    grid-column: 1/-1;
  }
  strong {
    display: block;
    font-size: clamp(56px, 8vw, 96px);
    color: var(--kh-text-accent);
    font-weight: 850;
  }
  .lead strong {
    font-size: clamp(86px, 14vw, 164px);
  }
  .food {
    background: var(--kh-palette-postcard);
    border-radius: 26px;
    padding: 10px 0 24px;
    row-gap: 0;
  }
  small {
    padding: 0 12px;
  }
  footer {
    padding: clamp(26px, 5vw, 60px) 16px;
    background: var(--kh-palette-petal);
    border-radius: 28px;
  }
  footer p {
    font: 400 clamp(24px, 3.2vw, 42px)/1.25 var(--kh-family-display);
  }
  footer p :global(.number) {
    font-family: Nunito, sans-serif;
    font-weight: 850;
    color: var(--kh-text-accent);
  }
  footer .action {
    width: fit-content;
    margin: auto;
    gap: 9px;
    padding-inline: 24px;
  }
  footer .ink {
    margin: 14px 0 28px;
  }
  @media (max-width: 640px) {
    header {
      grid-template-columns: 1fr;
      gap: 24px;
      padding: 24px;
    }
    figure {
      width: min(90%, 265px);
      margin: auto;
    }
    .numbers,
    .food {
      column-gap: 4px;
    }
    .numbers p {
      padding-inline: 6px;
      overflow-wrap: anywhere;
    }
  }
  @media (max-width: 370px) {
    .numbers,
    .food {
      grid-template-columns: 1fr;
    }
  }
</style>
