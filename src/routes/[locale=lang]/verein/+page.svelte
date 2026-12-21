<script lang="ts">
  import Association from '$lib/Association.svelte'
  let { data } = $props()
</script>

<Association locale={data.locale} section="verein" revision={data.pages.verein} />
