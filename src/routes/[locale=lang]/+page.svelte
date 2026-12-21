<script lang="ts">
  import { gallery, messages } from '$lib/i18n'
  import { mediaURL } from '$lib/profile'
  let { data } = $props()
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
  {/if}
  <div>
    <h1>
      {#if data.locale.startsWith('de')}Ein Platz in deinem <em>Herzen.</em>{:else}{t.title}{/if}
    </h1>
    <p>{gallery[data.locale].mission}</p>
    <a class="action" href={'/' + data.locale + '/katzen'}>{t.cats} →</a>
  </div>
</section>

<style>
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
