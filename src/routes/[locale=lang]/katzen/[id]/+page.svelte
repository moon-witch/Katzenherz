<script lang="ts">
  import Card from '$lib/Card.svelte'
  let { data } = $props()
</script>

<Card detail cat={data.cat} locale={data.locale} />
