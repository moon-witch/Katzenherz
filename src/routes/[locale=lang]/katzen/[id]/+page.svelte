<script lang="ts">
  import { messages } from '$lib/i18n'
  import Card from '$lib/Card.svelte'
  let { data } = $props()
</script>

<svelte:head
  ><title>{data.cat.name || messages[data.locale].colony} · {data.cat.location} · KatzenHerz</title
  ></svelte:head
>
<Card detail cat={data.cat} locale={data.locale} />
