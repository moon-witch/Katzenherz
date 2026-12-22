<script lang="ts">
  let { data } = $props()
  let base = $derived('/' + data.locale + '/admin/inhalte/')
</script>

<h1>Website &amp; <em>Sprachen</em></h1>
{#if data.assistant}<a class="action" href={base + 'neu'}>Neue Geschichte →</a>{/if}
{#each data.items as item (item.entry)}
  <p>
    <a href={base + item.entry}>{item.title} · {item.published ? 'Veröffentlicht' : 'Entwurf'} →</a>
  </p>
{/each}
