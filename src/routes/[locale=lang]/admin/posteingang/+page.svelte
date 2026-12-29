<script lang="ts">
  import { association } from '$lib/association'
  import IdHint from '$lib/components/common/IdHint.svelte'
  import { matchesWords } from '$lib/kai/capabilities'
  import { when } from '$lib/giving'
  let { data } = $props()
  let base = $derived(data.prefix + '/admin')
  let query = $state('')
  let pending = $derived(data.openOnly)
  const unanswered = $derived(data.items.filter((item) => !item.closed && !item.answered))
  const results = $derived(
    (pending ? unanswered : data.items).filter((item) =>
      matchesWords(
        query,
        item.email,
        item.donor ?? '',
        item.name,
        item.location,
        item.certificateYear
          ? 'Spendenbescheinigung ' + item.certificateYear
          : item.topic
            ? association.de.form[item.topic]
            : '',
      ),
    ),
  )
</script>

<div class="finance">
  <h1>Privater <em>Posteingang</em></h1>
  {#if data.items.length}
    <div class="filter">
      <input
        type="search"
        aria-label="Gespräche durchsuchen"
        placeholder="E-Mail, Katze, Ort oder Thema"
        bind:value={query}
      />
      <label
        ><input type="checkbox" bind:checked={pending} />Nur offene Fragen ({unanswered.length})</label
      >
      <small role="status">{results.length} Treffer</small>
    </div>
  {/if}
  {#each results as item (item.id)}
    <div class="identifiable">
      <a class="paper" href={base + '/posteingang/' + item.id}
        ><span
          >{item.certificateYear
            ? 'Spendenbescheinigung ' + item.certificateYear
            : item.topic
              ? association['de'].form[item.topic]
              : (item.name ?? 'Mitfutter-Katze')} · {item.location}<br />{item.donor ||
            item.email}<small class="preview">{item.preview}</small></span
        ><small class={{ waiting: !item.closed && !item.answered }}
          >{item.closed ? 'Abgeschlossen' : item.answered ? 'Beantwortet' : 'Antwort offen'} · {when(
            data.locale,
            item.updated,
          )} →</small
        ></a
      >
      <IdHint label="Gespräch" value={item.id} />
    </div>
  {:else}{#if data.items.length}
      <p>Keine passenden Gespräche.</p>
      <button
        class="chip"
        onclick={() => {
          pending = false
          query = ''
        }}>Alle Gespräche anzeigen</button
      >
    {:else}<p>Keine Fragen vorhanden.</p>{/if}{/each}
</div>

<style>
  .preview {
    display: block;
    color: var(--kh-text-secondary);
    overflow-wrap: anywhere;
    line-height: 1.45;
    font-weight: 450;
    margin-top: 0.25rem;
  }
  .filter {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
    flex-wrap: wrap;
    margin-bottom: 8px;
  }
  .filter input[type='search'] {
    width: 100%;
  }
  .filter label {
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    min-height: 44px;
    font-size: var(--kh-size-label);
  }
  .filter input[type='checkbox'] {
    width: 20px;
    height: 20px;
    accent-color: var(--kh-palette-berry);
  }
  .waiting {
    font-weight: 750;
    color: var(--kh-palette-berry);
  }
  .identifiable {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 4px;
  }
  .paper {
    display: flex;
    justify-content: space-between;
    gap: 4px 12px;
    flex-wrap: wrap;
    margin-bottom: 5px;
  }
  small {
    color: var(--kh-palette-pine);
  }
</style>
