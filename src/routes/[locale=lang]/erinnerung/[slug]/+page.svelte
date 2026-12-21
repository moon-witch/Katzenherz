<script lang="ts">
  import Memorial from '$lib/Memorial.svelte'
  let { data } = $props()
</script>

<Memorial id={data.id} name={data.name} locale={data.locale} image={data.image} copy={data.copy} />
