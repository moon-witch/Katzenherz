<script lang="ts">
  import OpenTasks from '$lib/components/kai/OpenTasks.svelte'
  let { data } = $props()
</script>

<OpenTasks queue={data.queue} base={data.prefix + '/admin'} />
