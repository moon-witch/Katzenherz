<script lang="ts">
  import { copyFor, type Post } from './updates'
  import { messages, type Locale } from './i18n'
  import { giving, when } from './giving'
  let {
    post,
    locale,
    preview = false,
  }: { post: Post; locale: Locale; preview?: boolean } = $props()
  let copy = $derived(copyFor(post.content, locale))
  let audience = $derived(
    locale === 'en'
      ? ['Sponsors only', 'Only for you']
      : locale === 'el'
        ? ['Μόνο για αναδόχους', 'Μόνο για εσένα']
        : ['Nur für Paten', 'Nur für dich'],
  )
</script>

<article>
  <small
    >{post.published ? when(locale, post.published) : giving[locale].updates} · {audience[
      post.personal ? 1 : 0
    ]}</small
  >
  <h2>{post.name ?? messages[locale].colony}</h2>
  {#if copy.language !== locale}<p>{messages[locale].fallback}</p>{/if}
  <div lang={copy.language}>
    {#if post.image}
      <img src={'/api/updates/' + post.id + (preview ? '?preview=1' : '')} alt={copy.alt} />
      {#if copy.caption}<small>{copy.caption}</small>{/if}
    {/if}
    <p>{copy.story}</p>
  </div>
</article>

<style>
  article {
    margin: 1rem 0;
  }
  img {
    width: 100%;
    border-radius: 16px;
    max-height: 70vh;
    object-fit: contain;
  }
  p {
    white-space: pre-wrap;
  }
  small {
    color: var(--kh-palette-fern);
  }
</style>
