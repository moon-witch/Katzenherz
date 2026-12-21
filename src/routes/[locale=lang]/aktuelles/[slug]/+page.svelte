<script lang="ts">
  import Story from '$lib/Story.svelte'
  let { data } = $props()
</script>

<Story item={data.item} locale={data.locale} />
