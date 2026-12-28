<script lang="ts">
  import { onMount, tick } from 'svelte'
  import { placeName } from '$lib/places'
  import { messages, type Locale } from '$lib/i18n'
  import { gifts } from '$lib/donations/gifts'
  import { mediaURL } from '$lib/profile'
  type Cat = { id: string; name: string | null; location: string; photo: string | null }
  let {
    cats,
    animal = $bindable(),
    locale,
  }: { cats: Cat[]; animal: string; locale: Locale } = $props()
  const t = $derived(gifts[locale])
  const chosen = $derived(cats.find((c) => c.id === animal)!)
  let enhanced = $state(false),
    open = $state(false),
    query = $state('')
  let trigger = $state<HTMLButtonElement>(),
    root = $state<HTMLDivElement>(),
    search = $state<HTMLInputElement>()
  const clean = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
  const results = $derived(
    cats.filter((c) => {
      const term = clean(
        [c.name ?? messages[locale].colony, c.location, placeName(c.location, locale)].join(' '),
      )
      return clean(query.trim())
        .split(/\s+/)
        .every((word) => term.includes(word))
    }),
  )
  function close() {
    open = false
    query = ''
  }
  async function toggle() {
    if (open) return close()
    open = true
    await tick()
    search?.focus({ preventScroll: true })
  }
  function outside(e: Event) {
    if (open && e.target instanceof Node && !root?.contains(e.target)) close()
  }
  onMount(() => {
    enhanced = true
  })
</script>

<svelte:window
  onpointerdown={outside}
  onfocusin={outside}
  onkeydown={(e) => {
    if (open && e.key === 'Escape') {
      e.preventDefault()
      close()
      trigger?.focus()
    }
  }}
/>
{#snippet row(c: Cat)}
  <img
    width="44"
    height="44"
    loading="lazy"
    src={c.photo ? mediaURL(c.photo, false, 480) : '/icons/gift-cat.svg'}
    alt=""
  />
  <span>{c.name ?? messages[locale].colony}<small>{placeName(c.location, locale)}</small></span>
{/snippet}
{#if enhanced}
  <div class="gift-cat" bind:this={root}>
    <input type="hidden" name="animal" value={animal} />
    <strong>{t.cat}</strong>
    <button
      type="button"
      class="selected"
      aria-label={t.cat + ' ' + (chosen.name ?? messages[locale].colony)}
      aria-expanded={open}
      bind:this={trigger}
      onclick={toggle}>{@render row(chosen)}</button
    >
    {#if open}
      <div class="picker workflow-enter">
        <input
          type="search"
          aria-label={t.search}
          placeholder={t.search}
          bind:this={search}
          bind:value={query}
          onkeydown={(e) => {
            if (e.key === 'Enter') e.preventDefault()
          }}
        />
        <div class="options">
          {#each results as cat (cat.id)}
            <button
              type="button"
              data-animal={cat.id}
              aria-pressed={cat.id === animal}
              onclick={() => {
                animal = cat.id
                close()
                trigger?.focus()
              }}
              >{@render row(cat)}{#if cat.id === animal}✓{/if}</button
            >
          {:else}<p role="status">{t.empty}</p>{/each}
        </div>
      </div>
    {/if}
  </div>
{:else}
  <label
    >{t.cat}<select name="animal" bind:value={animal}
      >{#each cats as cat (cat.id)}<option value={cat.id}
          >{cat.name ?? messages[locale].colony} · {placeName(cat.location, locale)}</option
        >{/each}</select
    ></label
  >
{/if}

<style>
  .gift-cat {
    min-width: 0;
  }
  button {
    display: flex;
    align-items: center;
    text-align: left;
    width: 100%;
    margin: 0;
    padding: 7px 10px;
    gap: 12px;
    border: 0;
    border-radius: 12px;
    background: white;
    color: var(--kh-palette-pine);
    box-shadow: none;
    font-size: 1rem;
  }
  button:hover,
  button[aria-pressed='true'] {
    background: var(--kh-palette-mist);
    color: var(--kh-palette-pine);
  }
  .selected,
  .picker {
    border: 1px solid var(--kh-field-border);
    margin-top: 5px;
  }
  .selected:after {
    content: '';
    width: 8px;
    height: 8px;
    flex: none;
    border: solid currentColor;
    border-width: 0 2px 2px 0;
    transform: rotate(45deg);
    margin: 0 7px 4px;
  }
  .selected[aria-expanded='true']:after {
    transform: rotate(225deg);
  }
  img {
    border-radius: 50%;
    object-fit: cover;
    flex: none;
  }
  span {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
    line-height: 1.25;
  }
  small {
    display: block;
    font-weight: 500;
    font-size: var(--kh-size-label);
  }
  .picker {
    padding: 6px;
    border-radius: 14px;
    background: white;
  }
  .options {
    max-height: min(34dvh, 260px);
    overflow: auto;
    overscroll-behavior: contain;
  }
  input {
    width: 100%;
    font-size: 16px;
    margin: 0 0 6px;
  }
</style>
