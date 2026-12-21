<script lang="ts">
  import { gifts } from '$lib/gifts'
  import Checkout from '$lib/Checkout.svelte'
  let { data, form } = $props()
</script>

<Checkout {data} invalid={form?.invalid} />

<a class="action" href={'/' + data.locale + '/schenken'}>{gifts[data.locale].give} →</a>
