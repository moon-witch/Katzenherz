<script lang="ts">
  import { matchesWords } from '$lib/kai/capabilities'
  let {
    cats,
    choose,
    disabled = false,
  }: {
    cats: { id: string; name: string | null; location: string }[]
    choose: (id: string) => void
    disabled?: boolean
  } = $props()
  let query = $state('')
  const results = $derived(
    query.trim()
      ? cats.filter((cat) =>
          matchesWords(query, cat.name ?? 'Mitfutter-Katze', cat.location, cat.id.slice(-6)),
        )
      : [],
  )
  let input = $state<HTMLInputElement>()
</script>

{#if cats.length > 10}
  <div class="picker">
    <input
      bind:this={input}
      type="search"
      autocomplete="off"
      {disabled}
      aria-label="Katze nach Name oder Ort suchen"
      placeholder="Name oder Ort suchen"
      bind:value={query}
      onkeydown={(e) => {
        if (e.key === 'Enter' && !e.isComposing) e.preventDefault()
      }}
    />
    {#if query.trim()}
      <small role="status"
        >{results.length > 5
          ? 'Die ersten 5 von ' + results.length + ' Treffern'
          : results.length
            ? 'Bitte Katze wählen'
            : 'Keine Treffer. Prüfe den Namen oder nutze die Liste.'}</small
      >
      {#each results.slice(0, 5) as cat (cat.id)}
        <button
          type="button"
          {disabled}
          onclick={() => {
            choose(cat.id)
            query = ''
            input?.focus({ preventScroll: true })
          }}
        >
          {cat.name ?? 'Mitfutter-Katze'} · {cat.location}
          <small>{cat.id.slice(-6)}</small>
        </button>
      {/each}
    {/if}
  </div>
{/if}

<style>
  .picker {
    display: grid;
    min-width: 0;
    gap: 4px;
  }
  input {
    width: 100%;
    min-width: 0;
  }
  button {
    display: flex;
    justify-content: space-between;
    align-items: center;
    text-align: left;
    overflow-wrap: anywhere;
    gap: 6px;
    min-height: 44px;
    background: var(--kh-palette-mist);
    color: var(--kh-palette-pine);
    border: 0;
    box-shadow: none;
    padding: 8px 10px;
    border-radius: 10px;
    font-size: var(--kh-size-label);
  }
  button:hover {
    color: var(--kh-palette-berry);
  }
  small {
    font-size: var(--kh-size-small);
    font-weight: 550;
  }
</style>
