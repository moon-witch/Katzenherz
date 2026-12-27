<script lang="ts">
  import { untrack, type ComponentProps } from 'svelte'
  import FormSection from '../common/FormSection.svelte'
  import EntryPicker from './EntryPicker.svelte'

  let {
    slots,
    initial,
    choices,
    title,
    label,
    hint,
  }: {
    slots: readonly string[]
    initial: string[]
    choices: ComponentProps<typeof EntryPicker>['choices']
    title: string
    label: string
    hint: string
  } = $props()
  let rows = $state(untrack(() => slots.map((key, i) => ({ key, id: initial[i] ?? '' }))))
  let ids = $derived(rows.map((row) => row.id))
  let titles = $derived(
    ids.map((id) => choices.find((c) => c.version === id)?.title.split(' · ')[0]).filter(Boolean),
  )
  function move(i: number) {
    const previous = rows[i - 1]
    rows[i - 1] = rows[i]
    rows[i] = previous
  }
</script>

<FormSection {title} detail={titles.join(' · ') || 'Keine Auswahl'}>
  <p>{hint}</p>
  {#each rows as row, i (row.key)}
    <div class="slot">
      <EntryPicker
        name={slots[i]}
        label={label + ' ' + (i + 1)}
        initial={row.id}
        choices={choices.filter((c) => c.version === ids[i] || !ids.includes(c.version))}
        onchoose={(value) => (row.id = value)}
      />
      {#if i && ids[i]}
        <button
          type="button"
          class="chip"
          aria-label={label + ' ' + (i + 1) + ' nach vorne'}
          onclick={() => move(i)}>↑ Nach vorne</button
        >
      {/if}
    </div>
  {/each}
</FormSection>

<style>
  p {
    margin: 0;
  }
  .slot {
    min-width: 0;
    display: grid;
    gap: 6px;
  }
  button {
    justify-self: end;
  }
</style>
