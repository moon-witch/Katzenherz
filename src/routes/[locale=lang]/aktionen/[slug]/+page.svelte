<script lang="ts">
  import Checkout from '$lib/components/giving/Checkout.svelte'
  let { data, form } = $props()
  let checkout: Checkout
  export const snapshot = {
    capture: () => checkout.capture(),
    restore: (v: ReturnType<Checkout['capture']>) => checkout.restore(v),
  }
</script>

<Checkout bind:this={checkout} {data} invalid={form?.invalid} />
