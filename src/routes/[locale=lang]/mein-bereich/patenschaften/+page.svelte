<script lang="ts">
  import Plans from '$lib/components/account/Plans.svelte'
  import SentGifts from '$lib/components/account/SentGifts.svelte'
  let { data } = $props()
</script>

<Plans {data} />
<SentGifts {data} />
