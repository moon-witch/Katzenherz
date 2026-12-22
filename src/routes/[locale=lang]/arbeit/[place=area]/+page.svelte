<script lang="ts">
  import Association from '$lib/Association.svelte'
  let { data } = $props()
</script>

<Association
  locale={data.locale}
  section={data.place}
  work={data.pages.arbeit}
  cats={data.cats}
  campaigns={data.campaigns}
/>
