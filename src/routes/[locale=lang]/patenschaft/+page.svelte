<script lang="ts">
  import Album from '../katzen/Album.svelte'
  let { data } = $props()
  let album: Album
  export const snapshot = {
    capture: () => album.snapshot.capture(),
    restore: (value: ReturnType<Album['snapshot']['capture']>) => album.snapshot.restore(value),
  }
</script>

<Album bind:this={album} {data} sponsoring />
