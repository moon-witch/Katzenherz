<script lang="ts">
  import Checkout from '$lib/Checkout.svelte'
  let { data, form } = $props()
</script>

<Checkout {data} invalid={form?.invalid} />
