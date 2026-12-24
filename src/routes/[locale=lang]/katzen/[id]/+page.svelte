<script lang="ts">
  import SearchHead from '$lib/SearchHead.svelte'
  import { mediaURL } from '$lib/profile'
  import { page } from '$app/state'
  import { entryCopy } from '$lib/account/entry'
  import { messages } from '$lib/i18n'
  import Card from '$lib/components/public/Card.svelte'
  let { data } = $props()
</script>

<SearchHead
  heading={(data.cat.name || messages[data.locale].colony) + ' · ' + data.cat.location}
  body={data.cat.story}
  language={data.cat.language}
  photo={data.cat.photo ? mediaURL(data.cat.photo) : ''}
  alt={data.cat.alt}
/>

{#if page.url.searchParams.get('saved') === '1' && data.cat.saved}<p role="status">
    {entryCopy(data.locale, data.cat.name ?? messages[data.locale].colony, data.cat.location).done}
  </p>{/if}
<Card detail cat={data.cat} locale={data.locale} />
