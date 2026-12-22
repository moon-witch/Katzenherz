<script lang="ts">
  let { data } = $props()
  let base = $derived('/' + data.locale + '/admin/aktionen/')
</script>

<h1>Spendenaktionen</h1>
{#if data.assistant}<a class="action" href={base + 'neu'}>Neue Aktion →</a>{/if}
{#each data.items as item (item.id)}
  <p class="paper">
    <a href={base + item.id}>{item.title} →</a><br />
    {item.open ? 'Offen' : item.released ? 'Abgeschlossen' : 'Entwurf'}{item.draft && item.open
      ? ' · Änderungen im Entwurf'
      : ''}
  </p>
{/each}
