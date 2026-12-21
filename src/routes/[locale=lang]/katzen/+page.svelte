<script lang="ts">
  import Card from '$lib/Card.svelte'
  import { filters, messages } from '$lib/i18n'
  let { data } = $props()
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

<h1>{t.cats}</h1>
<form method="get" class="filters">
  <input
    name="q"
    type="search"
    aria-label={t.search}
    placeholder={t.search}
    value={data.filters.q ?? ''}
  />
  {#each choices as choice (choice.name)}
    <select name={choice.name} aria-label={choice.label} value={data.filters[choice.name] ?? ''}>
      <option value="">{choice.label}</option>
      {#each Object.entries(choice.items) as [key, label] (key)}<option value={key}>{label}</option
        >{/each}
    </select>
  {/each}
  <button>{t.filter}</button><a href={'/' + data.locale + '/katzen'}>{f[14]}</a>
</form>
<div class="grid">
  {#each data.cats as cat (cat.id)}<Card {cat} locale={data.locale} />{:else}<p>{t.empty}</p>{/each}
</div>
