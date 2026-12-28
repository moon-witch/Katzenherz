<script lang="ts">
  import { mediaURL } from '$lib/profile'
  import Icon from '$lib/Icon.svelte'
  import { coverage } from '$lib/account/coverage'
  import { questions } from '$lib/account/questions'
  import { messages } from '$lib/i18n'
  import Pager from '$lib/components/common/Pager.svelte'
  import Update from '$lib/components/account/Update.svelte'
  import { giving, when } from '$lib/giving'
  let { data } = $props()
  let t = $derived(giving[data.locale])
  let base = $derived(data.prefix + '/mein-bereich')
  let portrait = $derived(data.cats.find((c) => c.id === data.id))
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
  <div class="heading">
    {#if portrait?.photo}<img
        src={mediaURL(portrait.photo, false, 480)}
        alt={portrait.alt ?? ''}
      />{/if}
    <div>
      <h1>
        {data.locale === 'en' ? 'Time with' : data.locale === 'el' ? 'Μαζί με' : 'Zeit mit'}
        <em>{data.cat.name ?? messages[data.locale].colony}</em>
      </h1>
      <p>
        {data.cat.location}{#if data.cat.active}
          · {t.active}{/if}
      </p>
    </div>
  </div>
  {#if !data.cat.active}<p>{coverage[data.locale].ended}</p>{/if}
  <div class="columns">
    <aside>
      <section class="paper sage">
        <h2>{labels[0]}</h2>
        {#if data.cat.ask}<a class="action" href={data.prefix + '/mein-bereich/fragen/' + data.id}
            ><Icon name="chat" size={18} />{questions[data.locale].ask}</a
          >{/if}
        {#if !data.cat.ask}<a href={base + '/fragen'}>{questions[data.locale].list}</a>{/if}
        {#if video}<a href={base + '/medien/' + video.id}
            >{data.locale === 'el' ? 'Βίντεο' : 'Video'}</a
          >{/if}
        {#if note}<a href={base + '/nachrichten/' + note.id}>{labels[1]}</a>{/if}
      </section>
      {#if data.cats.length > 1}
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
      {#if !data.newer && data.exchanges.length}
        <section class="paper exchanges">
          <h2>{labels[0]}</h2>
          {#each data.exchanges as q (q.id)}
            <a href={base + '/fragen/' + data.id + '/' + q.id}
              ><small>{when(data.locale, q.updated)}</small>
              <strong>{q.question}</strong><span>{q.answer ?? questions[data.locale].open}</span>
              <Icon name="arrow" size={18} /></a
            >
          {/each}
        </section>
      {/if}
      {#each data.posts as post (post.id)}<Update {post} locale={data.locale} />{:else}<p>
          {data.cat.ask ? questions[data.locale].waiting : t.empty}
        </p>{/each}
      <Pager older={data.older} newer={data.newer} locale={data.locale} />
    </div>
  </div>
</div>

<style>
  .exchanges {
    margin-top: 16px;
  }
  .exchanges a {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 4px 12px;
    width: 100%;
    font-size: 1rem;
    text-decoration: none;
    padding-top: 10px;
    border-top: 1px solid var(--kh-border-divider);
  }
  .exchanges a :is(small, strong, span) {
    grid-column: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
  }
  .exchanges a span {
    color: var(--kh-text-secondary);
    font-weight: 500;
  }
  .exchanges a :global(svg) {
    grid-column: 2;
    grid-row: 1/4;
    align-self: center;
  }

  .heading {
    display: flex;
    align-items: center;
    gap: clamp(16px, 3vw, 34px);
    margin: 18px 0 24px;
  }
  .heading img {
    width: clamp(82px, 14vw, 148px);
    aspect-ratio: 1;
    object-fit: cover;
    border: 5px solid white;
    box-shadow: var(--kh-shadow-print);
    transform: rotate(-4deg);
    border-radius: 8px;
  }
  .heading h1,
  .heading p {
    margin: 0;
  }
  .heading p {
    margin-top: 8px;
    color: var(--kh-text-secondary);
  }
  .action {
    gap: 8px;
  }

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
      grid-row: 1;
    }
    aside section.paper {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      padding: 0;
      box-shadow: none;
      background: none;
      border: none;
    }
    aside h2 {
      display: none;
    }
  }
</style>
