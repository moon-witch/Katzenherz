<script lang="ts">
  import Clip from '$lib/components/account/Clip.svelte'
  import { messages } from '$lib/i18n'
  import { when } from '$lib/giving'
  let { data } = $props()
  let locale = $derived(data.locale)
</script>

<h1>
  {locale === 'en' ? 'Visiting' : locale === 'el' ? 'Επίσκεψη σε' : 'Ein Besuch bei'}
  <em>{data.post.name ?? messages[locale].colony}</em>
</h1>
<p>
  {when(locale, data.post.published!)} · {locale === 'en'
    ? 'Private video'
    : locale === 'el'
      ? 'Ιδιωτικό βίντεο'
      : 'Privates Video'}
</p>
{#key data.post.id}<Clip post={data.post} {locale} />{/key}
