<script lang="ts">
  import AreaShell from '$lib/AreaShell.svelte'
  let { data, children } = $props()
  let base = $derived('/' + data.locale + '/admin')
  const destinations = [
    ['', 'Redaktion'],
    ['entwuerfe', 'Entwürfe & Uploads'],
    ['instagram', 'Instagram'],
    ['offline', 'Ohne Verbindung'],
    ['katzen', 'Katzen verwalten'],
    ['inhalte', 'Website & Sprachen'],
    ['posteingang', 'Posteingang'],
    ['beitraege', 'Beiträge & Zahlungen'],
    ['aktionen', 'Spendenaktionen'],
    ['verlauf', 'Verlauf'],
  ]
  let section = $derived(data.path.split('/')[2])
</script>

{#if !data.editor || !section || section === 'seiten'}{@render children()}
{:else}
  <AreaShell
    editor
    title="Redaktion"
    links={destinations.map(([path, label]) => [base + (path ? '/' + path : ''), label])}
    current={base + '/' + section}>{@render children()}</AreaShell
  >
{/if}
