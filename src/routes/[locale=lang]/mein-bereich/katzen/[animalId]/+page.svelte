<script lang="ts">
  import { coverage } from '$lib/account/coverage'
  import { questions } from '$lib/account/questions'
  import { messages } from '$lib/i18n'
  import Pager from '$lib/components/common/Pager.svelte'
  import Update from '$lib/components/account/Update.svelte'
  import { giving } from '$lib/giving'
  let { data } = $props()
  let t = $derived(giving[data.locale])
  let base = $derived(data.prefix + '/mein-bereich')
  let video = $derived(data.posts.find((post) => post.video))
  let note = $derived(data.posts.find((post) => post.personal))
  let labels = $derived(
    data.locale === 'en'
      ? ['Your conversations', 'Personal note', 'My cats']
      : data.locale === 'el'
        ? ['Οι συζητήσεις σου', 'Προσωπικό μήνυμα', 'Οι γάτες μου']
        : ['Dein Austausch', 'Persönliche Nachricht', 'Meine Katzen'],
  )
</script>

<div class="finance timeline">
  <a href={data.prefix + '/mein-bereich'}>← {messages[data.locale].login}</a>
  <a href={base + '/patenschaften'}>{t.plans}</a>
  <h1>
    {data.locale === 'en' ? 'Time with' : data.locale === 'el' ? 'Μαζί με' : 'Zeit mit'}
    <em>{data.cat.name ?? messages[data.locale].colony}</em>
  </h1>
  <p>
    {data.cat.location}{#if data.cat.active}
      · {t.active}{/if}
  </p>
  {#if !data.cat.active}<p>{coverage[data.locale].ended}</p>{/if}
  <div class="columns">
    <aside>
      <section class="paper">
        <h2>{labels[0]}</h2>
        {#if data.cat.ask}<a class="action" href={data.prefix + '/mein-bereich/fragen/' + data.id}
            >{questions[data.locale].ask}</a
          >{/if}
        {#if !data.cat.ask}<a href={base + '/fragen'}>{questions[data.locale].list}</a>{/if}
        {#if video}<a href={base + '/medien/' + video.id}
            >{data.locale === 'el' ? 'Βίντεο' : 'Video'}</a
          >{/if}
        {#if note}<a href={base + '/nachrichten/' + note.id}>{labels[1]}</a>{/if}
      </section>
      {#if data.cats.length}
        <section class="paper">
          <h2>{labels[2]}</h2>
          {#each data.cats as cat (cat.id)}
            <a
              aria-current={cat.id === data.id ? 'page' : undefined}
              href={base + '/katzen/' + cat.id}
              >{cat.name ?? messages[data.locale].colony} · {cat.location} · {cat.active
                ? t.active
                : coverage[data.locale].history}</a
            >
          {/each}
        </section>
      {/if}
    </aside>
    <div id="updates" tabindex="-1">
      {#each data.posts as post (post.id)}<Update {post} locale={data.locale} />{:else}<p>
          {data.cat.ask ? questions[data.locale].waiting : t.empty}
        </p>{/each}
      <Pager older={data.older} newer={data.newer} locale={data.locale} />
    </div>
  </div>
</div>

<style>
  #updates :global(article:first-child) {
    background: var(--kh-palette-postcard);
    border-radius: 24px;
    box-shadow: none;
  }
  .timeline > a:first-child {
    margin-inline-end: 18px;
  }
  .timeline {
    max-width: 1180px;
  }
  .columns {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 16px;
  }
  aside {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
  }
  section {
    flex: 1 1 270px;
    display: grid;
    justify-items: start;
    gap: 12px;
  }
  h2 {
    font:
      400 1.55rem Georgia,
      serif;
    margin: 0;
  }
  a[aria-current] {
    color: inherit;
    font-weight: bold;
  }
  @media (min-width: 960px) {
    .columns {
      grid-template-columns: minmax(0, 1.75fr) minmax(0, 1fr);
      gap: 24px;
    }
    aside {
      grid-column: 2;
      grid-row: 1;
      align-self: start;
      margin-top: 1rem;
    }
    #updates {
      grid-row: 1;
    }
  }
  @media (max-width: 959px) {
    aside {
      grid-row: 2;
    }
    section.paper {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      padding: 0;
      box-shadow: none;
      background: none;
      border: none;
    }
    h2 {
      display: none;
    }
  }
</style>
