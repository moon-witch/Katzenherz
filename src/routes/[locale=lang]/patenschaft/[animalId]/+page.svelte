<script lang="ts">
  import { giving } from '$lib/giving'
  import Checkout from '$lib/components/giving/Checkout.svelte'
  let { data, form } = $props()
</script>

<svelte:head><title>{giving[data.locale].title} · KatzenHerz</title></svelte:head>

<Checkout {data} invalid={form?.invalid} />
