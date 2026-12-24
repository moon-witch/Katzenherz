<script lang="ts">
  import IdHint from '$lib/components/common/IdHint.svelte'
  import { tick, untrack } from 'svelte'
  import { liveSearch } from '$lib/navigation/liveSearch'
  import { kinds } from '$lib/kai/kaiWork'
  import Icon from '$lib/Icon.svelte'
  type Choice = {
    version: string
    title: string
    kind: string
    published: string | null
    excerpt: string | null
    image: boolean
  }
  let {
    label,
    name,
    choices,
    initial = '',
    onchoose,
  }: {
    label: string
    name: string
    choices: Choice[]
    initial?: string
    onchoose?: (id: string) => void
  } = $props()
  let selected = $state(untrack(() => initial))
  let active = $derived(choices.find((c) => c.version === selected))
  let open = $state(false),
    query = $state(''),
    limit = $state(3)
  let trigger: HTMLButtonElement,
    input = $state<HTMLInputElement>()
  const id = $props.id()
  function type(c: Choice) {
    return c.kind === 'story'
      ? 'Blogeintrag'
      : c.kind === 'campaign'
        ? kinds.campaign
        : kinds.profile
  }
  function date(c: Choice) {
    return c.published
      ? new Date(c.published).toLocaleDateString('de-CH', { timeZone: 'Europe/Zurich' })
      : ''
  }
  function clean(s: string) {
    return s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
  }
  let results = $derived(
    choices.filter((c) => {
      const text = clean([type(c), c.title, c.excerpt, date(c), c.version.slice(-6)].join(' '))
      return clean(query)
        .trim()
        .split(/\s+/)
        .every((word) => text.includes(word))
    }),
  )
  async function toggle(show: boolean) {
    query = ''
    limit = 3
    open = show
    await tick()
    if (show) input?.focus()
    else trigger?.focus({ preventScroll: true })
  }
  function choose(value: string) {
    selected = value
    onchoose?.(value)
    void toggle(false)
  }
  function image(c: Choice) {
    return (
      '/api/' +
      (c.kind === 'story' ? 'stories' : c.kind === 'campaign' ? 'campaigns' : 'media') +
      '/' +
      c.version +
      '?w=480'
    )
  }
</script>

{#snippet item(c: Choice)}
  {#if c.image}<img src={image(c)} alt="" width="50" height="50" loading="lazy" />{/if}
  <span
    ><strong>{c.title}</strong><small>{type(c)} · {date(c)}</small>
    {#if c.excerpt}<small>{c.excerpt}</small>{/if}
  </span>
{/snippet}
<div class="entryPicker" data-choice-name={name}>
  <input type="hidden" {name} value={selected} />
  <strong
    >{label}
    {#if active}<IdHint value={active.version} label="Version" />{/if}</strong
  >
  <button
    type="button"
    class="pick"
    bind:this={trigger}
    aria-expanded={open}
    aria-controls={id}
    onclick={() => toggle(!open)}
  >
    {#if active}{@render item(active)}{:else}<span
        >{selected ? 'Auswahl nicht mehr verfügbar' : label + ' auswählen'}</span
      >{/if}
    <Icon name="search" size={18} />
  </button>
  <div {id} hidden={!open}>
    {#if open}
      <input
        type="search"
        bind:this={input}
        placeholder="Name, Titel, Ort oder Text"
        aria-label={label + ' suchen'}
        onkeydown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault()
            e.stopPropagation()
            void toggle(false)
          }
        }}
        {@attach liveSearch((v) => {
          query = v
          limit = 3
        })}
      />
      <small role="status"
        >{results.length === 1 ? '1 Eintrag' : results.length + ' Einträge'}</small
      >
      {#each results.slice(0, limit) as c (c.version)}
        <div class="choice">
          <button
            type="button"
            class="pick"
            aria-pressed={selected === c.version}
            onclick={() => choose(c.version)}>{@render item(c)}</button
          >
          <IdHint value={c.version} label="Version" />
        </div>{/each}
      {#if results.length > limit}<button type="button" class="chip" onclick={() => (limit += 3)}
          >Mehr anzeigen ({results.length - limit})</button
        >{/if}
      {#if selected}<button type="button" class="chip" onclick={() => choose('')}
          >Auswahl entfernen</button
        >{/if}
      <button type="button" class="chip" onclick={() => toggle(false)}>Schließen</button>
    {/if}
  </div>
</div>

<style>
  .choice {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
  }
  .entryPicker {
    min-width: 0;
    display: grid;
    gap: 6px;
    grid-template-columns: minmax(0, 1fr);
  }
  .pick {
    background: white;
    color: var(--kh-palette-pine);
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    text-align: left;
    border: 1px solid var(--kh-field-border);
    border-radius: 14px;
    min-height: 48px;
    box-shadow: none;
    padding: 10px 12px;
    white-space: normal;
    margin-block: 3px;
  }
  .pick:hover,
  .pick[aria-pressed='true'],
  .pick[aria-expanded='true'] {
    background: var(--kh-palette-mist);
    border-color: var(--kh-palette-fern);
  }
  span {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  small {
    display: block;
    font-weight: 500;
    line-height: 1.4;
    margin-top: 3px;
  }
  img {
    flex: none;
    object-fit: cover;
    border-radius: 10px;
  }
  input {
    width: 100%;
    min-width: 0;
  }
  .chip {
    margin: 4px 4px 0 0;
  }
</style>
