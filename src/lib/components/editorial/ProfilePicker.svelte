<script lang="ts">
  import { liveSearch } from '$lib/navigation/liveSearch'
  import { getContext, tick } from 'svelte'
  import { page } from '$app/state'
  import { assign, type Entry } from '$lib/kai/guide'
  import {
    cleanOption,
    findOption,
    optionKey,
    type ProfileOptions,
  } from '$lib/editorial/profileOptions'
  import { revealTab } from '$lib/navigation/tabMotion'
  let { field, selected }: { field: Entry; selected?: () => void } = $props()
  const options = getContext<ProfileOptions>('profileOptions')
  let kind: keyof ProfileOptions = $derived(field.name === 'location' ? 'location' : 'personality')
  let title = $derived(kind === 'location' ? 'Standort' : 'Persönlichkeit')
  let root: HTMLDivElement,
    trigger: HTMLButtonElement,
    search = $state<HTMLInputElement>()
  let active = $state(false),
    busy = $state(false),
    query = $state(''),
    term = $state(''),
    problem = $state(''),
    value = $state('')
  let filtered = $derived(options[kind].filter((v) => optionKey(v).includes(optionKey(term))))
  let match = $derived(findOption(options[kind], query))
  let adding = $state(false)
  const id = $props.id()
  $effect(() => {
    const input = field
    const sync = () => (value = input.value)
    function invalid(event: Event) {
      if (!trigger?.getClientRects().length || input.closest('[hidden].original')) return
      event.preventDefault()
      trigger.focus()
      problem = 'Bitte wähle einen Standort.'
    }
    sync()
    input.addEventListener('input', sync)
    input.addEventListener('invalid', invalid)
    return () => {
      input.removeEventListener('input', sync)
      input.removeEventListener('invalid', invalid)
    }
  })
  function close(focus = false) {
    if (busy) return
    active = adding = false
    query = term = problem = ''
    if (focus) trigger.focus({ preventScroll: true })
  }
  function choose(text: string) {
    assign(field, text)
    close(true)
    selected?.()
  }
  async function save() {
    if (!cleanOption(query) || busy) return
    if (match) return choose(match)
    busy = true
    problem = ''
    try {
      const response = await fetch('/api/admin/profile-options', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-session': page.data.stamp },
        body: JSON.stringify({ field: kind, value: query }),
        redirect: 'error',
      })
      if (!response.ok) throw Error()
      const result = await response.json()
      if (!findOption(options[kind], result.value))
        options[kind] = [...options[kind], result.value].sort((a, b) => a.localeCompare(b, 'de'))
      busy = false
      if (root?.isConnected) choose(result.value)
    } catch {
      busy = false
      problem = 'Speichern fehlgeschlagen. Prüfe Verbindung und Anmeldung.'
    }
  }
</script>

<svelte:window
  onpointerdown={(e) => {
    if (active && !root.contains(e.target as Node)) close()
  }}
  onkeydowncapture={(e) => {
    if (active && e.key === 'Escape') {
      e.preventDefault()
      e.stopImmediatePropagation()
      close(true)
    }
  }}
/>
<div
  class="picker"
  bind:this={root}
  onfocusout={(e) => {
    if (e.relatedTarget && !root.contains(e.relatedTarget as Node)) close()
  }}
>
  <span>{title}</span>
  <button
    bind:this={trigger}
    type="button"
    class="trigger"
    aria-label={title}
    aria-describedby={id + '-value'}
    aria-expanded={active}
    aria-controls={id}
    onclick={async () => {
      if (active) return close()
      active = true
      await tick()
      search?.focus()
    }}
    ><span id={id + '-value'}>{value || 'Bitte wählen'}</span><span aria-hidden="true">⌄</span
    ></button
  >
  {#if active}
    <div class="options" {id} {@attach revealTab}>
      <input
        aria-label={title + ' suchen oder hinzufügen'}
        placeholder="Suchen oder neu eingeben"
        bind:this={search}
        bind:value={query}
        {@attach liveSearch((v) => (term = v))}
        disabled={busy}
        maxlength={kind === 'location' ? 100 : 200}
        onkeydown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            if (match) choose(match)
            else if (adding) void save()
          }
        }}
      />
      {#if !adding}
        <div class="results">
          {#if kind === 'personality' && !query}<button type="button" onclick={() => choose('')}
              >Ohne Angabe</button
            >{/if}
          {#each filtered as option (option)}
            <button
              type="button"
              aria-label={option}
              aria-pressed={optionKey(value) === optionKey(option)}
              onclick={() => choose(option)}>{option}</button
            >
          {:else}<small>Keine passende Option</small>{/each}
        </div>
        <button
          type="button"
          class="add"
          onclick={() => {
            adding = true
            search?.focus()
          }}>+ {title} hinzufügen</button
        >
      {:else}
        <small>Diese Option steht danach allen in der Redaktion zur Verfügung.</small>
        <button type="button" class="add" disabled={busy || !cleanOption(query)} onclick={save}
          >{busy
            ? 'Speichern …'
            : match
              ? 'Vorhandene Option wählen'
              : 'Dauerhaft speichern'}</button
        >
        <button type="button" disabled={busy} onclick={() => (adding = false)}>Zurück</button>
      {/if}
    </div>
  {/if}
  {#if problem}<p role="alert">{problem}</p>{/if}
</div>

<style>
  .picker {
    display: grid;
    min-width: 0;
    gap: 5px;
    font-weight: 750;
    font-size: var(--kh-size-small);
  }
  .picker button,
  .picker input {
    font-size: var(--kh-size-body);
    width: 100%;
    min-height: 44px;
    min-width: 0;
    text-align: left;
    overflow-wrap: anywhere;
    white-space: normal;
  }
  .picker button {
    padding: 9px 12px;
    border-radius: 12px;
    box-shadow: none;
    background: white;
    color: var(--kh-palette-pine);
    display: flex;
    justify-content: space-between;
    font-weight: 500;
    gap: 6px;
  }
  .picker .trigger {
    min-height: 50px;
    border: 1px solid #827e76;
    align-items: center;
  }
  .options {
    background: white;
    border: 1px solid var(--kh-border-divider);
    border-radius: 16px;
    box-shadow: 0 6px 15px #273c3110;
    padding: 8px;
    display: grid;
    gap: 6px;
    grid-template-columns: minmax(0, 1fr);
  }
  .results {
    max-height: min(200px, 30dvh);
    overflow: auto;
    overscroll-behavior: contain;
  }
  .picker button:hover,
  .picker button[aria-pressed='true'] {
    background: var(--kh-palette-mist);
  }
  .picker button[aria-pressed='true']::after {
    content: '✓';
  }
  .picker .add {
    font-weight: 800;
    color: var(--kh-palette-berry);
  }
</style>
