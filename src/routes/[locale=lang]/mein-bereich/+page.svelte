<script lang="ts">
  import { journey } from '$lib/journey'
  import { navigating } from '$app/state'
  import Icon from '$lib/Icon.svelte'
  import { mediaURL } from '$lib/profile'
  import { coverage } from '$lib/coverage'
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
  let settings = $derived(
    data.locale === 'el' ? 'Ρυθμίσεις' : data.locale === 'en' ? 'Settings' : 'Einstellungen',
  )
  let labels = $derived(
    data.locale === 'en'
      ? ['Welcome', 'back!', 'News from', 'Timeline']
      : data.locale === 'el'
        ? ['Καλώς', 'ήρθες!', 'Νέα από', 'Ιστορικό']
        : ['Schön, dass du', 'da bist!', 'Neues von', 'Zum Verlauf'],
  )
  let duplicates = $derived(
    new Set(
      data.cats
        .filter((c, i, all) => all.findIndex((other) => other.name === c.name) !== i)
        .map((c) => c.name),
    ),
  )
  let pending = $derived(
    navigating.to?.url.pathname === base &&
      navigating.to.url.searchParams.get('cat') !== data.selected?.id,
  )
  let count = $derived(data.cats.filter((c) => c.active).length)
</script>

<div class="top">
  <div>
    <h1>
      {#if data.displayName}{labels[0]}
        {labels[1].slice(0, -1)}, <em>{data.displayName}!</em>{:else}{labels[0]}
        <em>{labels[1]}</em>{/if}
    </h1>
    {#if count}<p>
        {data.locale === 'en'
          ? 'Cats you support'
          : data.locale === 'el'
            ? 'Γάτες που στηρίζεις'
            : 'Aktive Patenschaften'} · {count}
      </p>{/if}
  </div>
  <a class="settings" aria-label={settings} href={base + '/konto'}
    ><Icon name="settings" /><span>{settings}</span></a
  >
</div>
{#if data.plans.some((p) => p.grace && !p.graceEnded && p.state === 'active')}<a
    class="action"
    href={base + '/zahlungen'}>{t.billing} · {t.retry} →</a
  >{/if}
<div class="columns">
  <section>
    <h2>{t.plans}</h2>
    <form
      method="GET"
      class="switcher"
      aria-label={t.plans}
      data-sveltekit-noscroll
      data-sveltekit-keepfocus
    >
      {#each data.cats as cat (cat.id)}
        <button
          class="cat"
          name="cat"
          value={cat.id}
          aria-pressed={cat.id === data.selected?.id}
          aria-controls="updates"
        >
          {#if cat.photo}<img src={mediaURL(cat.photo, false, 480)} alt="" />{/if}
          <span
            >{cat.name ?? messages[data.locale].colony}<small
              class={{ distinct: duplicates.has(cat.name) }}
              >{cat.location} · {cat.active ? t.active : coverage[data.locale].history}</small
            ></span
          ><span class="arrow">→</span>
        </button>
      {:else}
        <a href={'/' + data.locale + '/katzen'}>{messages[data.locale].cats} →</a>
      {/each}
    </form>
    <nav aria-label={journey[data.locale].manage}>
      <a href={base + '/patenschaften'}>{t.plans} →</a>
      <a href={base + '/fragen'}>{questions[data.locale].list} →</a>
      <a href={base + '/geschenke'}>{gifts[data.locale].mine} →</a>
      <a class="impact" href={base + '/wirkung'}
        ><span
          >{impact[data.locale].link}<small
            >{impact[data.locale].all} · {money(data.locale, data.total)}</small
          ></span
        > →</a
      >
      <a href={base + '/zahlungen'}>{t.billing} →</a>
    </nav>
  </section>
  <section>
    <div id="updates" tabindex="-1" aria-live="polite" aria-busy={pending}>
      {#if !pending}
        <h2>
          {data.selected
            ? labels[2] +
              ' ' +
              (data.selected.name ?? messages[data.locale].colony) +
              (duplicates.has(data.selected.name) ? ' · ' + data.selected.location : '')
            : t.updates}
        </h2>
        {#each data.posts as post, i (post.id)}
          <Update {post} locale={data.locale} />
          {#if i === 0 && data.selected}{@render links()}{/if}
          <a href={base + '/nachrichten/' + post.id}>{post.name} · {t.updates} →</a>
        {:else}<p>{t.empty}</p>{/each}
        {#if !data.posts.length && data.selected}{@render links()}{/if}
        <Pager
          cat={data.selected?.id}
          older={data.older}
          newer={data.newer}
          locale={data.locale}
        />{/if}
    </div>
  </section>
</div>

{#snippet links()}
  {#if data.selected}
    <div class="links">
      {#if data.selected.ask}<a class="action" href={base + '/fragen/' + data.selected.id}
          >{questions[data.locale].ask} →</a
        >{/if}
      <a href={base + '/katzen/' + data.selected.id}>{labels[3]} →</a>
    </div>
  {/if}
{/snippet}

<style>
  .switcher .cat span {
    overflow-wrap: anywhere;
    min-width: 0;
  }
  .top em {
    white-space: nowrap;
  }
  .top h1 {
    margin-bottom: 6px;
  }
  .top p {
    margin: 0;
  }
  .top .settings {
    gap: 6px;
    color: inherit;
    font-size: 14px;
  }
  @media (max-width: 760px) {
    .top {
      display: grid;
      grid-template-columns: 1fr 44px;
      align-items: start;
    }
    .settings span {
      display: none;
    }
    .settings {
      justify-content: center;
    }
  }

  .links {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    margin: 12px 0;
  }
  .links .action {
    width: auto;
    color: white;
    padding-inline: 20px;
  }
  form.switcher {
    display: block;
    padding: 0;
    margin: 0;
    background: none;
    box-shadow: none;
    border: 0;
  }
  .switcher .cat {
    text-align: left;
    color: var(--kh-text-primary);
    width: 100%;
    font-size: 19px;
  }
  .switcher .cat small {
    font-size: 14px;
  }
  .cat .arrow {
    flex: none;
  }

  .switcher img {
    width: 68px;
    height: 68px;
    object-fit: cover;
    border-radius: 50%;
  }
  h1 {
    font-size: var(--kh-size-account);
  }
  .switcher .cat {
    padding: 10px 12px;
    gap: 14px;
  }
  .cat span {
    flex: 1;
  }
  .impact {
    margin-top: 20px;
    padding: 24px;
    border-radius: 24px;
    background: var(--kh-surface-feature);
  }
  @media (max-width: 760px) {
    h1 {
      font-size: var(--kh-size-page-phone);
    }
    form.switcher {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
    }
    .switcher .cat {
      flex: 1;
      min-width: 125px;
      font-size: 16px;
      margin: 0;
      gap: 6px;
    }
    .switcher img {
      width: 42px;
      height: 42px;
    }
    .cat .arrow,
    .switcher small:not(.distinct) {
      display: none;
    }
    .columns section:first-child {
      display: contents;
    }
    .columns section:last-child {
      grid-row: 3;
    }
    .columns h2 {
      margin-bottom: 8px;
      font-size: 25px;
    }
    .columns.columns {
      gap: 10px;
    }
  }
  .cat {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
  }
  @media (min-width: 761px) {
    .top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
    }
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
  .cat[aria-pressed='true'] {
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
