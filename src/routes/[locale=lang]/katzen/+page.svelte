<script lang="ts">
  import { discovery } from '$lib/discovery'
  import Deck from '$lib/Deck.svelte'
  import Card from '$lib/Card.svelte'
  import { filters, messages } from '$lib/i18n'
  let { data } = $props()
  let selected = $state('')
  let filtered = $derived(Object.entries(data.filters).some(([k, v]) => k !== 'card' && !!v))
  let active = $derived(
    filtered
      ? undefined
      : (data.deck.find((c) => c.id === (selected || data.filters.card)) ?? data.deck[0]),
  )
  let matches = $derived(filtered ? data.cats : data.cats.filter((cat) => cat.id !== active?.id))
  export const snapshot = {
    capture: () => selected,
    restore: (id: string) => {
      selected = id
    },
  }
  let t = $derived(messages[data.locale])
  let d = $derived(discovery[data.locale])
  let dialog = $state<HTMLDialogElement>()

  let original: string[] = []
  function openFilters() {
    original = Array.from(dialog!.querySelectorAll('select'), (s) => s.value)
    dialog?.showModal()
  }
  function dismiss() {
    dialog!.querySelectorAll('select').forEach((s, i) => (s.value = original[i]))
    dialog?.close()
  }
  let f = $derived(filters[data.locale])
  let choices = $derived([
    { name: 'sex', label: f[0], items: { w: f[1], m: f[2] } },
    { name: 'age', label: f[3], items: { young: f[4], adult: f[5], senior: f[6], unknown: f[7] } },
    { name: 'need', label: f[8], items: { care: f[9], colony: t.colony } },
    {
      name: 'location',
      label: f[10],
      items: Object.fromEntries(data.locations.map((l) => [l, l])),
    },
    {
      name: 'order',
      label: f[11],
      items: { az: t.search + ' A–Z', za: t.search + ' Z–A', young: f[12], old: f[13] },
    },
  ])
</script>

<svelte:head><title>{d.title} · KatzenHerz</title></svelte:head>{#if active}<Deck
    cats={data.deck}
    {active}
    locale={data.locale}
    choose={(id) => (selected = id)}
  />{/if}
<div class="tools">
  <h1 id="catalogue" tabindex="-1">{d.title}</h1>
  {#key JSON.stringify(data.filters)}
    <form method="get" class="filters" onsubmit={() => dialog?.close()}>
      <input
        name="q"
        type="search"
        aria-label={t.search}
        placeholder={d.search}
        defaultValue={data.filters.q ?? ''}
      />
      <button type="button" onclick={openFilters}>{d.filter}</button>
      {#each choices.slice(-1) as choice (choice.name)}
        <select
          name={choice.name}
          aria-label={choice.label}
          onchange={(e) => e.currentTarget.form?.requestSubmit()}
          defaultValue={data.filters[choice.name] ?? ''}
        >
          <option value="">{choice.label}</option>
          {#each Object.entries(choice.items) as [key, label] (key)}<option value={key}
              >{label}</option
            >{/each}
        </select>
      {/each}
      <dialog bind:this={dialog} oncancel={dismiss} aria-labelledby="filter-title">
        <h2 id="filter-title">{d.filter}</h2>
        {#each choices.slice(0, -1) as choice (choice.name)}
          <label
            >{choice.label}
            <select
              name={choice.name}
              aria-label={choice.label}
              defaultValue={data.filters[choice.name] ?? ''}
            >
              <option value="">{choice.label}</option>
              {#each Object.entries(choice.items) as [key, label] (key)}<option value={key}
                  >{label}</option
                >{/each}
            </select>
          </label>
        {/each}
        <button>{t.filter}</button>
        <button type="button" onclick={dismiss}
          >{data.locale === 'en'
            ? 'Cancel'
            : data.locale === 'el'
              ? 'Ακύρωση'
              : 'Abbrechen'}</button
        >
      </dialog>
    </form>
  {/key}
</div>
<div class="count" role="status">
  {active ? d.more : t.cats} · {matches.length}
  {#if filtered}<a href={'/' + data.locale + '/katzen'}>{f[14]}</a>{/if}
</div>
<div class="grid">
  {#each matches as cat (cat.id)}<Card catalogue {cat} locale={data.locale} />{:else}<p>
      {t.empty}
    </p>{/each}
</div>

<style>
  .tools {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    flex-wrap: wrap;
  }
  h1 {
    font-size: var(--kh-size-section);
    margin: 0;
  }
  .filters {
    grid-template-columns: minmax(0, 1.3fr) auto minmax(0, 1fr);
    max-width: 100%;
  }
  .filters > button,
  .filters > input,
  .filters > select {
    border-radius: var(--kh-radius-pill);
    background: var(--kh-surface-raised);
    color: inherit;
    min-height: 44px;
    padding: 8px 16px;
    border: 1px solid var(--kh-border-control);
  }
  dialog {
    border: none;
    border-radius: 26px;
    width: min(94%, 470px);
    padding: 24px;
    color: inherit;
    max-height: 92dvh;
  }
  dialog::backdrop {
    background: var(--kh-surface-backdrop);
  }
  dialog label,
  dialog button {
    display: block;
    margin-top: 12px;
  }
  dialog button[type='button'] {
    color: inherit;
    background: var(--kh-surface-private);
  }
  .count {
    font-size: 15px;
    margin-top: 12px;
    font-weight: 700;
  }
  .count a {
    color: var(--kh-text-accent);
  }
  .grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 30px 22px;
    margin-top: 14px;
  }
  @media (max-width: 1020px) {
    .grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }
  @media (max-width: 760px) {
    .grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 17px 12px;
    }
    .filters {
      width: 100%;
      grid-template-columns: auto minmax(0, 1fr);
    }
    .filters > input {
      grid-column: 1/-1;
    }
  }
  @media (max-width: 369px) {
    .grid {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
