<script lang="ts">
  import { impact } from '$lib/impact'
  import { questions } from '$lib/questions'
  import { gifts } from '$lib/gifts'
  import Pager from '$lib/Pager.svelte'
  import Update from '$lib/Update.svelte'
  import { giving, money } from '$lib/giving'
  import { messages } from '$lib/i18n'
  let { data } = $props()
  let t = $derived(giving[data.locale]),
    base = $derived('/' + data.locale + '/mein-bereich')
  let cats = $derived([
    ...new Map(
      [...data.plans, ...data.received.filter((g) => g.started)].map((p) => [p.animal, p] as const),
    ).values(),
  ])
</script>

<div class="top">
  <h1>{messages[data.locale].login}</h1>
  <a href={base + '/benachrichtigungen'}>{t.preferences} →</a>
</div>
<div class="columns">
  <section>
    <h2>{t.plans}</h2>
    {#each cats as cat (cat.animal)}
      <a class="cat" href={base + '/katzen/' + cat.animal}>
        <span>{cat.name ?? messages[data.locale].colony}<small>{cat.location}</small></span> →
      </a>
    {:else}
      <a href={'/' + data.locale + '/katzen'}>{messages[data.locale].cats} →</a>
    {/each}
    <a href={base + '/patenschaften'}>{t.plans} →</a>
    <a href={base + '/fragen'}>{questions[data.locale].list} →</a>
    <a href={base + '/geschenke'}>{gifts[data.locale].mine} →</a>
    <a class="cat" href={base + '/wirkung'}
      ><span
        >{impact[data.locale].link}<small
          >{impact[data.locale].all} · {money(data.locale, data.total)}</small
        ></span
      > →</a
    >
    <a href={base + '/zahlungen'}>{t.billing} →</a>
  </section>
  <section>
    <h2>{t.updates}</h2>
    <div id="updates" tabindex="-1">
      {#each data.posts as post (post.id)}
        <Update {post} locale={data.locale} />
        <a href={base + '/nachrichten/' + post.id}>{post.name} · {t.updates} →</a>
      {:else}<p>{t.empty}</p>{/each}
      <Pager older={data.older} newer={data.newer} locale={data.locale} />
    </div>
  </section>
</div>

<style>
  .top,
  .cat {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
  }
  .columns {
    display: grid;
    gap: 24px;
    margin-top: 1rem;
  }
  a {
    color: var(--kh-palette-rose);
  }
  section:first-child a {
    display: flex;
  }
  .cat {
    padding: 14px 18px;
    background: white;
    border-radius: 16px;
    border: 1px solid var(--kh-palette-cream);
    margin: 12px 0;
    color: inherit;
  }
  .cat:hover,
  .cat:first-of-type {
    background: #ffefeb;
    border-color: var(--kh-palette-rose);
  }
  small {
    display: block;
    font-weight: 600;
  }
  h2 {
    font:
      400 1.8rem Georgia,
      serif;
    color: inherit;
    letter-spacing: -0.04em;
  }
  @media (min-width: 800px) {
    .columns {
      grid-template-columns: 32% minmax(0, 1fr);
      gap: 5%;
    }
  }
</style>
