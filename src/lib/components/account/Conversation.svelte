<script lang="ts">
  import { placeName } from '$lib/places'
  import Postcard from '$lib/Postcard.svelte'
  import { type Locale, messages } from '$lib/i18n'
  import { mediaURL } from '$lib/profile'
  import MessageBubbles from './MessageBubbles.svelte'
  import type { Message } from '$lib/account/questions'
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
    children?: Snippet
    aside?: Snippet
  } = $props()
</script>

<div class={aside ? 'split' : 'thread'}>
  <section>
    {#if entries.length}
      <MessageBubbles {locale} {entries} {asker} />
    {/if}
    {@render children?.()}
  </section>
  {#if aside}<aside>
      {#if cat.photo}<Postcard
          src={mediaURL(cat.photo)}
          caption={(cat.name ?? messages[locale].colony) + ' · ' + placeName(cat.location, locale)}
          city={placeName(cat.location, locale)}
          alt={cat.alt ?? ''}
        />{:else}<p>{placeName(cat.location, locale)}</p>{/if}
      {@render aside()}
    </aside>{/if}
</div>

<style>
  .thread {
    max-width: 720px;
    margin: auto;
  }
  .split {
    align-items: start;
  }
  section,
  aside {
    width: 100%;
    min-width: 0;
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
    section :global(form.paper) {
      padding: 14px;
    }
  }
  aside :global(a) {
    display: flex;
    color: var(--kh-palette-rose);
  }
</style>
