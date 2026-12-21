<script lang="ts">
  import { gifts } from '$lib/gifts'
  import Checkout from '$lib/Checkout.svelte'
  let { data, form } = $props()
</script>

<Checkout {data} invalid={form?.invalid} />

<a class="gift" href={'/' + data.locale + '/schenken'}>{gifts[data.locale].give} →</a>

<style>
  .gift {
    color: var(--kh-text-accent);
    margin-top: 12px;
  }
</style>
