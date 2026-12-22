<script lang="ts">
  import { page } from '$app/state'
  import { entryCopy } from '$lib/entry'
  import { messages } from '$lib/i18n'
  import Card from '$lib/Card.svelte'
  let { data } = $props()
</script>

<svelte:head
  ><title>{data.cat.name || messages[data.locale].colony} · {data.cat.location} · KatzenHerz</title
  ></svelte:head
>
{#if page.url.searchParams.get('saved') === '1' && data.cat.saved}<p role="status">
    {entryCopy(data.locale, data.cat.name ?? messages[data.locale].colony, data.cat.location).done}
  </p>{/if}
<Card detail cat={data.cat} locale={data.locale} />
