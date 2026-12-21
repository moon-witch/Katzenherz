<script lang="ts">
  let { data } = $props()
  let base = $derived('/' + data.locale + '/admin/entwuerfe/')
</script>

<div class="finance">
  <h1>Private <em>Neuigkeiten</em></h1>
  <p>Neue Nachricht für eine Katze mit Patenschaft</p>
  {#each data.animals as cat (cat.id)}
    <a class="paper" href={base + 'neu?animal=' + cat.id}
      >{cat.name ?? 'Mitfutter-Katze'} · {cat.location} · {cat.id.slice(-8)} →</a
    >
  {:else}<p>Noch keine Patenschaften.</p>{/each}
  <h2>Entwürfe und Veröffentlichungen</h2>
  {#each data.drafts as item (item.id)}<p>
      <a href={base + item.id + (item.published ? '' : '?step=review')}
        >{item.name ?? 'Mitfutter-Katze'} · {item.personal ? 'Persönlich' : 'Für Paten'} · {item.published
          ? 'Veröffentlicht'
          : 'Entwurf'} · {item.id.slice(-8)}</a
      >
    </p>{/each}
</div>
