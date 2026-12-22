<script lang="ts">
  import { localStory } from '$lib/story'
  import Story from '$lib/Story.svelte'
  let { data } = $props()
</script>

<svelte:head><title>{localStory(data.item, data.locale).title} · KatzenHerz</title></svelte:head>
<Story item={data.item} locale={data.locale} />
