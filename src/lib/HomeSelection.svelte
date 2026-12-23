<script lang="ts">
  import Story from './Story.svelte'
  import type { Story as Article } from './story'
  import type { Locale } from './i18n'
  import type { Highlight } from './server/routine'
  import { mediaURL } from './profile'
  let {
    home,
    locale,
  }: {
    home: { story: Article | null; highlights: Record<'chania' | 'peristeri', Highlight | null> }
    locale: Locale
  } = $props()
</script>

{#if home.story || home.highlights.chania || home.highlights.peristeri}
  <section class="highlights">
    {#if home.story}<Story item={home.story} {locale} card />{/if}
    {#each [home.highlights.chania, home.highlights.peristeri] as cat, i (i)}
      {#if cat}<a href={'/' + locale + '/katzen/' + cat.id}>
          <img
            src={mediaURL(cat.version, false, 480)}
            loading="lazy"
            alt={cat.alt}
            lang="de"
            width="480"
            height="360"
          />
          <strong>{cat.name} · {i ? 'Peristeri' : 'Chania'}</strong></a
        >{/if}
    {/each}
  </section>
{/if}

<style>
  .highlights {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 255px), 1fr));
    gap: 24px;
    margin-top: 32px;
    align-items: start;
  }
  a {
    padding: 10px;
    background: white;
    border-radius: 12px;
    box-shadow: var(--kh-shadow-print);
    text-decoration: none;
  }
  img {
    display: block;
    width: 100%;
    height: auto;
    aspect-ratio: 4/3;
    object-fit: cover;
    border-radius: 8px;
  }
  strong {
    display: block;
    padding: 14px 6px;
    font-size: 1.15rem;
  }
</style>
