<script lang="ts">
  import Postcard from '$lib/Postcard.svelte'
  import { type Locale, messages } from '$lib/i18n'
  import { mediaURL } from '$lib/profile'
  import { when } from '$lib/giving'
  import { questions, type Message } from '$lib/account/questions'
  import type { Snippet } from 'svelte'
  let {
    locale,
    entries,
    cat,
    asker,
    children,
    aside,
  }: {
    locale: Locale
    entries: Message[]
    cat: { photo: string | null; alt: string | null; name: string | null; location: string }
    asker?: string
    children: Snippet
    aside?: Snippet
  } = $props()
</script>

<div class={aside ? 'split' : 'thread'}>
  <section>
    {#if entries.length}
      <div class={{ paper: !!aside }}>
        {#each entries as entry (entry.id)}
          <div id={'message-' + entry.id} class={entry.answer ? 'answer' : 'speech'}>
            <strong>{entry.answer ? 'KatzenHerz' : (asker ?? questions[locale].you)}</strong>
            <p dir="auto">{entry.body}</p>
            <small>{when(locale, entry.sent)}</small>
          </div>
        {/each}
      </div>
    {/if}
    {@render children()}
  </section>
  {#if aside}<aside>
      {#if cat.photo}<Postcard
          src={mediaURL(cat.photo)}
          caption={(cat.name ?? messages[locale].colony) + ' · ' + cat.location}
          city={cat.location}
          alt={cat.alt ?? ''}
        />{:else}<p>{cat.location}</p>{/if}
      {@render aside()}
    </aside>{/if}
</div>

<style>
  .thread {
    max-width: 720px;
    margin: auto;
  }
  .thread :is(.answer, .speech) {
    width: fit-content;
    max-width: 85%;
    overflow-wrap: anywhere;
  }
  .thread .speech {
    margin-left: auto;
    margin-right: 0;
    border-radius: 22px 22px 4px 22px;
  }
  .thread .answer {
    margin-left: 0;
    margin-right: auto;
    border-radius: 22px 22px 22px 4px;
  }
  .split {
    align-items: start;
  }
  section,
  aside {
    width: 100%;
    min-width: 0;
  }
  .paper {
    margin-bottom: 1rem;
  }
  .speech,
  .answer {
    background: var(--kh-palette-cream);
    border-radius: 24px 24px 24px 0;
    padding: 16px;
    margin: 0 10% 12px 0;
  }
  .answer {
    background: #edf1e8;
    border-radius: 24px 24px 0 24px;
    margin: 0 0 12px 10%;
  }
  p {
    white-space: pre-wrap;
    margin: 6px 0;
  }
  small {
    font-size: 0.82rem;
  }
  section :global(textarea) {
    display: block;
    font: inherit;
    width: 100%;
    max-width: 100%;
    padding: 12px;
    border: 1px solid var(--kh-palette-fern);
    border-radius: 14px;
    color: inherit;
    resize: vertical;
  }
  aside :global(.seal) {
    right: 0;
  }
  @media (max-width: 760px) {
    aside {
      max-width: 420px;
      margin-inline: auto;
    }
    .paper,
    section :global(form.paper) {
      padding: 14px;
    }
    .speech,
    .answer {
      padding: 12px;
    }
  }
  aside :global(a) {
    display: flex;
    color: var(--kh-palette-rose);
  }
</style>
