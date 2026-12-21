<script lang="ts">
  import Association from '$lib/Association.svelte'
  let { data } = $props()
</script>

<Association locale={data.locale} section="arbeit" revision={data.pages.arbeit} />
