<script lang="ts">
  import { onMount } from 'svelte'
  import { install } from '$lib/install'
  import Postcard from '$lib/Postcard.svelte'
  let { data } = $props()
  let t = $derived(install[data.locale])
  let standalone = $state(false)
  onMount(() => {
    const display = matchMedia('(display-mode: standalone)')
    const update = () => {
      standalone = display.matches || ('standalone' in navigator && navigator.standalone === true)
    }
    update()
    display.addEventListener('change', update)
    return () => display.removeEventListener('change', update)
  })
</script>

<svelte:head><title>{t.link} · KatzenHerz</title></svelte:head>
<div class="split">
  <div>
    <h1>KatzenHerz <em>{t.title}</em></h1>
    <p>{t.intro}</p>
    <figure class="print">
      <Postcard scene={1} />
      <figcaption>Chania ♡</figcaption>
    </figure>
  </div>
  <section class="paper">
    <h2>{t.phone}</h2>
    {#if standalone}<p role="status">{t.ready}</p>
    {:else}
      {#each ['iPhone', 'Android'] as phone (phone)}
        <details>
          <summary>{phone}</summary>
          <ol>
            {#each phone === 'iPhone' ? t.ios : t.android as step (step)}<li>{step}</li>{/each}
          </ol>
        </details>
      {/each}
    {/if}
    <p>{t.launch}</p>
    <a class="action" href={'/' + data.locale}>{t.home} →</a>
  </section>
</div>

<style>
  h1 em {
    display: block;
  }
  h1:lang(el) em {
    font:
      italic 1em Georgia,
      serif;
  }
  .split > div,
  section {
    width: 100%;
    min-width: 0;
  }
  .split {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  figure.print {
    padding: 10px;
    width: 94%;
    margin: 24px auto 10px;
  }
  figcaption {
    font:
      700 1.65rem Caveat,
      cursive;
    text-align: center;
  }
  h2 {
    font:
      400 2.1rem/1.1 Georgia,
      serif;
    color: inherit;
    letter-spacing: -0.04em;
    margin: 0 0 16px;
  }
  details {
    border-radius: 18px;
    background: var(--kh-palette-mist);
    margin: 12px 0;
  }
  summary {
    display: list-item;
    padding: 18px;
    font-weight: 900;
  }
  ol {
    margin: 0;
    padding: 0 24px 18px 42px;
  }
  li + li {
    margin-top: 10px;
  }
  .action {
    width: auto;
    padding-inline: 24px;
  }
  @media (min-width: 761px) {
    p {
      font-size: 1.16rem;
    }
  }
</style>
