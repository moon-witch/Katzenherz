<script lang="ts">
  import { onDestroy, untrack } from 'svelte'
  import { coatLabels, coats, type Coat } from '$lib/coat'
  let {
    version,
    count,
    approved,
    local,
    initial,
    pending = $bindable(false),
  }: {
    approved: boolean
    version: string
    count: number
    local?: Coat
    initial?: Coat | 'unclassified'
    pending?: boolean
  } = $props()
  const labels = coatLabels['de-CH']
  let choice = $state<Coat | 'unclassified' | ''>(untrack(() => initial ?? ''))
  let cached = $state(false)
  let proposal = $state<Coat | 'uncertain'>()
  let issue = $state('')
  let manual = $state(false)
  const controller = new AbortController()
  onDestroy(() => {
    controller.abort()
    pending = false
  })
  async function inspect() {
    if (pending || proposal) return
    pending = true
    issue = ''
    try {
      const response = await fetch('/api/admin/coat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        redirect: 'error',
        body: JSON.stringify({ version, consent: true }),
        signal: controller.signal,
      })
      if (response.status === 409) {
        issue = 'Der Entwurf ist gerade in Bearbeitung. Bitte öffne ihn erneut.'
        return
      }
      if (!response.ok) throw Error()
      const result = await response.json()
      if (result.count !== count || !(result.coat === 'uncertain' || coats.includes(result.coat)))
        throw Error()
      cached = result.cached === true
      proposal = result.coat
      if (!manual) choice = result.coat === 'uncertain' ? 'unclassified' : result.coat
    } catch {
      if (!controller.signal.aborted)
        issue = 'Kai ist gerade nicht erreichbar. Du kannst die Fellfarbe selbst wählen.'
    } finally {
      if (!controller.signal.aborted) pending = false
    }
  }
</script>

<div class="coat-suggestion">
  <label
    >Fellfarbe
    <select name="reviewCoat" bind:value={choice} onchange={() => (manual = true)}>
      <option value="">{local ? 'Lokaler Vorschlag · ' + labels[local] : 'Selbst auswählen'}</option
      >
      {#each coats as value (value)}<option {value}>{labels[value]}</option>{/each}
      <option value="unclassified">Ohne Farbzuordnung</option>
    </select></label
  >
  <div role="status" aria-live="polite">
    {#if cached}Gespeicherte Auswertung ·
    {/if}
    {#if pending}Kai schaut sich {count === 1 ? 'das Foto' : 'die Fotos'} an …
    {:else if proposal === 'uncertain'}Die Fellfarbe ist nicht eindeutig. Bitte wähle sie selbst
      oder lass sie offen.
    {:else if proposal}Kai schlägt anhand von {count === 1 ? 'einem Foto' : count + ' Fotos'}
      <strong>{labels[proposal]}</strong>
      vor. {manual
        ? 'Deine Auswahl bleibt erhalten.'
        : 'Bitte prüfe die Auswahl, besonders bei mehrfarbigem Fell.'}
    {:else if issue}{issue}
    {:else if approved}Du kannst deine Auswahl vor der Freigabe ändern.{:else}Nur wenn du zustimmst,
      sendet Kai {count === 1 ? 'ein verkleinertes Foto' : count + ' verkleinerte Fotos'} ohne Metadaten
      an OpenAI. Bitte nutze diese Funktion nur mit freigegebenen Katzenfotos ohne erkennbare Personen.{/if}
  </div>
  {#if !proposal && !pending && !issue && !approved}
    <button type="button" onclick={inspect}>Zustimmen und mit Kai prüfen</button>
  {/if}
</div>

<style>
  .coat-suggestion {
    display: grid;
    gap: 0.65rem;
    min-width: 0;
    padding: 1rem;
    background: var(--kh-surface-private);
    border-radius: 1.15rem;
    overflow-wrap: anywhere;
  }
  label {
    display: grid;
    gap: 0.4rem;
    font-weight: 650;
    min-width: 0;
  }
  select {
    width: 100%;
    min-width: 0;
    max-width: 100%;
  }
  [role='status'] {
    font-size: var(--kh-size-label);
    line-height: 1.5;
  }
  button {
    justify-self: start;
    min-height: 44px;
    padding: 0.65rem 0.95rem;
    border-radius: 1.4rem;
    background: var(--kh-surface-raised);
    color: var(--kh-text-primary);
    border: 1px solid currentColor;
    font-weight: 650;
    transition:
      opacity 0.2s,
      transform 0.2s;
  }
  button:hover {
    opacity: 0.82;
  }
  button:active {
    transform: scale(0.98);
  }
</style>
