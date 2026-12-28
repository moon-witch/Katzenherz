<script lang="ts">
  import { association } from '$lib/association'
  import IdHint from '$lib/components/common/IdHint.svelte'
  import { when } from '$lib/giving'
  let { data } = $props()
  let base = $derived(data.prefix + '/admin')
</script>

<div class="finance">
  <h1>Privater <em>Posteingang</em></h1>
  <p>Geschützte Fragen · Keine KI-Verarbeitung</p>
  {#each data.items as item (item.id)}
    <div class="identifiable">
      <a class="paper" href={base + '/posteingang/' + item.id}
        ><span
          >{item.topic ? association['de'].form[item.topic] : (item.name ?? 'Mitfutter-Katze')} · {item.location}<br
          />{item.email}</span
        ><small
          >{item.closed ? 'Abgeschlossen' : item.answered ? 'Beantwortet' : 'Antwort offen'} · {when(
            data.locale,
            item.updated,
          )} →</small
        ></a
      >
      <IdHint label="Gespräch" value={item.id} />
    </div>
  {:else}<p>Keine Fragen vorhanden.</p>{/each}
</div>

<style>
  .identifiable {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 4px;
  }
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
