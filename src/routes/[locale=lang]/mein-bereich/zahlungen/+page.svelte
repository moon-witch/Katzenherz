<script lang="ts">
  import Plans from '$lib/components/account/Plans.svelte'
  let { data } = $props()
</script>

<div class="finance"><Plans billing {data} /></div>
