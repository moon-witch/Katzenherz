<script lang="ts">
  import { when } from '$lib/giving'
  let { data } = $props()
  let base = $derived('/' + data.locale + '/admin')
</script>

<div class="finance">
  <a href={base}>← Redaktion</a>
  <h1>Privater <em>Posteingang</em></h1>
  <p>Geschützte Fragen · Keine KI-Verarbeitung</p>
  {#each data.items as item (item.id)}
    <a class="paper" href={base + '/posteingang/' + item.id}
      ><span>{item.name ?? 'Mitfutter-Katze'} · {item.location}<br />{item.email}</span><small
        >{item.closed ? 'Abgeschlossen' : item.answered ? 'Beantwortet' : 'Antwort offen'} · {when(
          data.locale,
          item.updated,
        )} →</small
      ></a
    >
  {:else}<p>Keine Fragen vorhanden.</p>{/each}
</div>

<style>
  .paper {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 12px;
  }
  small {
    color: var(--kh-palette-pine);
  }
</style>
