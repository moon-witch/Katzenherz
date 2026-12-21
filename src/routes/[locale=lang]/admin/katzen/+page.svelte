<script lang="ts">
  let { data } = $props()
  let root = $derived('/' + data.locale + '/admin/katzen/')
</script>

<h1>Unsere <em>Katzen</em></h1>
<p>Profile, Sichtbarkeit und Patenschaften</p>
<a class="action" href={root + 'neu'}>Neue Katze anlegen →</a>
<div class="paper">
  {#each data.records as item (item.id)}
    <div class="row">
      <a class="animal" href={root + item.id}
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
      {#if item.live}<a href={'/' + data.locale + '/admin/gedenken/' + item.id}
          >Lebensstatus prüfen →</a
        >{/if}
    </div>
  {/each}
</div>

<style>
  .action {
    width: auto;
    padding-inline: 24px;
    margin: 12px 0;
  }
  .row,
  .animal {
    display: flex;
    align-items: center;
    gap: 14px;
  }
  .row {
    padding-block: 14px;
    min-height: 62px;
    border-bottom: 1px solid var(--kh-border-divider);
    flex-wrap: wrap;
  }
  .animal {
    justify-content: space-between;
    flex: auto;
  }
  .row a {
    color: var(--kh-text-accent);
  }
  .animal span {
    color: var(--kh-text-primary);
  }
  small {
    font-weight: 500;
  }
</style>
