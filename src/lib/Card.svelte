<script lang="ts">
  import type { catalogue } from './server/catalogue'
  import { messages, type Locale } from './i18n'
  let {
    cat,
    locale,
    detail = false,
  }: {
    cat: Awaited<ReturnType<typeof catalogue>>[number]
    locale: Locale
    detail?: boolean
  } = $props()
  let t = $derived(messages[locale])
</script>

<article>
  <div class="photo">{t.photo}</div>
  <h2><a href={'/' + locale + '/katzen/' + cat.id}>{cat.name ?? t.colony}</a></h2>
  {cat.location}
  {#if !cat.available}<p>{t.closed}</p>{/if}
  {#if detail}
    {#if locale !== 'de'}<p>{t.fallback}</p>{/if}
    <p lang="de">{cat.story}</p>
  {/if}
  <form method="POST">
    <input type="hidden" name="id" value={cat.id} />
    <button
      name={cat.saved ? 'remove' : 'save'}
      aria-label={(cat.saved ? t.remove : t.save) +
        ' ' +
        (cat.name ?? t.colony) +
        ' ' +
        cat.location}>{cat.saved ? '♥' : '♡'} {cat.saved ? t.remove : t.save}</button
    >
  </form>
</article>
