<script lang="ts">
  import Plans from '$lib/components/account/Plans.svelte'
  import { contributionsCopy } from '$lib/contribution'
  import { page } from '$app/state'
  let { data, form } = $props()
</script>

<div class="finance">
  {#if form?.invalid}<p role="alert">{contributionsCopy[data.locale].error}</p>
  {:else if page.url.searchParams.has('updated')}<p role="status">
      {contributionsCopy[data.locale].saved}
    </p>{/if}<Plans {data} />
</div>
