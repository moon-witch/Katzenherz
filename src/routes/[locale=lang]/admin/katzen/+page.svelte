<script lang="ts">
  let { data } = $props()
  let root = $derived('/' + data.locale + '/admin/katzen/')
</script>

<h1>Unsere <em>Katzen</em></h1>
<p>Profile, Sichtbarkeit und Patenschaften</p>
<a class="action" href={root + 'neu'}>Neue Katze anlegen →</a>
{#each data.records as item (item.id)}
  <a class="paper" href={root + item.id}
    ><span
      >{item.name || 'Mitfutter-Katze'} · {item.location}<br /><small
        >{item.id.slice(-8)} · {item.draft
          ? 'Entwurf'
          : item.listed
            ? 'Öffentlich'
            : 'Ausgeblendet'}</small
      ></span
    > Bearbeiten</a
  >
  {#if item.live}<a href={'/' + data.locale + '/admin/gedenken/' + item.id}>Lebensstatus prüfen →</a
    >{/if}
{/each}

<style>
  .paper {
    display: flex;
    justify-content: space-between;
    margin-top: 1rem;
    gap: 12px;
  }
  small {
    font-weight: 500;
  }
</style>
