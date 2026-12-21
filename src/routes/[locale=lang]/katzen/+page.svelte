<script lang="ts">
  import Deck from '$lib/Deck.svelte'
  import Card from '$lib/Card.svelte'
  import { filters, messages } from '$lib/i18n'
  let { data } = $props()
  let selected = $state('')
  let active = $derived(data.deck.find((c) => c.id === selected) ?? data.deck[0])
  let matches = $derived(
    Object.values(data.filters).some(Boolean)
      ? data.cats
      : data.cats.filter((cat) => cat.id !== active?.id),
  )
  export const snapshot = {
    capture: () => selected,
    restore: (id: string) => {
      selected = id
    },
  }
  let t = $derived(messages[data.locale])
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

{#if active}<Deck
    cats={data.deck}
    {active}
    locale={data.locale}
    choose={(id) => (selected = id)}
  />{/if}
<h1>{t.cats} <small>({matches.length})</small></h1>
{#key JSON.stringify(data.filters)}
  <form method="get" class="filters">
    <input
      name="q"
      type="search"
      aria-label={t.search}
      placeholder={t.search}
      defaultValue={data.filters.q ?? ''}
    />
    {#each choices as choice (choice.name)}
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
    {/each}
    <button>{t.filter}</button><a href={'/' + data.locale + '/katzen'}>{f[14]}</a>
  </form>
{/key}
<div class="grid">
  {#each matches as cat (cat.id)}<Card {cat} locale={data.locale} />{:else}<p>{t.empty}</p>{/each}
</div>
