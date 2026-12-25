<script lang="ts">
  import type { Locale } from './i18n'
  import { journal } from './homeJournal'
  import Stamp from './Stamp.svelte'
  let { locale }: { locale: Locale } = $props()
  const copy = $derived(journal[locale])
</script>

<section class="letter">
  <figure>
    <img src="/photos/jaron.webp" loading="lazy" alt="Jaron" width="520" height="520" />
    <figcaption>Jaron · Chania</figcaption>
  </figure>
  <div>
    <Stamp city="Chania" />
    <span>{copy.example}</span>
    <h2>{copy.from} <em>{copy.place}</em></h2>
    <p>{copy.note}</p>
    <p>{copy.promise}</p>
  </div>
</section>

<style>
  .letter {
    position: relative;
    display: grid;
    grid-template-columns: 30% 1fr;
    align-items: center;
    gap: 6%;
    max-width: 970px;
    margin: 84px auto 0;
    padding: 24px 5%;
    border-block: 1px dashed var(--kh-border-panel);
    background: var(--kh-surface-photo);
    border-radius: 8px;
    box-shadow: 0 6px 26px #50382109;
  }
  figure {
    margin: 0;
    rotate: -4deg;
    background: white;
    box-shadow: var(--kh-shadow-print);
    padding: 9px 9px 0;
  }
  img {
    display: block;
    width: 100%;
    height: auto;
    object-fit: cover;
  }
  figcaption {
    padding: 8px 0;
    text-align: center;
    font: 600 24px/1.12 var(--kh-family-hand);
  }
  div {
    position: relative;
  }
  div :global(.seal) {
    top: -8px;
    right: -4%;
    bottom: auto;
    width: 17%;
    opacity: 0.55;
  }
  span {
    display: block;
    padding-right: 15%;
    color: var(--kh-text-accent);
    font-size: 14px;
    font-weight: 700;
  }
  h2 {
    margin: 6px 0 16px;
    padding-right: 10%;
    font: 400 clamp(29px, 2.7vw, 40px)/1.14 var(--kh-family-display);
    letter-spacing: -0.04em;
  }
  p {
    margin: 0;
    text-wrap: pretty;
  }
  p:first-of-type {
    font: italic 400 clamp(19px, 1.6vw, 23px)/1.42 var(--kh-family-display);
    margin-bottom: 16px;
  }
  @media (max-width: 670px) {
    .letter {
      grid-template-columns: 1fr;
      gap: 24px;
      padding: 0 6% 24px;
      margin-top: 96px;
    }
    figure {
      width: min(60%, 200px);
      margin: -30px auto 0;
    }
    figcaption {
      font-size: 21px;
    }
    div :global(.seal) {
      width: 22%;
      top: -62px;
    }
    span,
    h2 {
      padding: 0;
    }
  }
</style>
