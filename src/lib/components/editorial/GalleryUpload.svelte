<script lang="ts">
  import PhotoOrder from './PhotoOrder.svelte'
  import LanguagePicker from '../common/LanguagePicker.svelte'
  import type { Locale } from '$lib/i18n'
  import { untrack } from 'svelte'
  import { extraPhotos } from '$lib/profile'
  import { assign } from '$lib/kai/guide'
  import { revealTab } from '$lib/navigation/tabMotion'
  let {
    form,
    busy,
    back,
    submit,
    language = $bindable(),
    focusField,
  }: {
    form: HTMLFormElement
    busy: boolean
    back: () => void
    submit: () => void
    language: Locale
    focusField: string
  } = $props()
  const input = (key: string) => form.elements.namedItem(key) as HTMLInputElement | null
  const slots = untrack(() => [
    input('photo')!,
    ...extraPhotos.map((i) => input('extra' + i)).filter((s) => s !== null),
  ])
  const multiple = slots.length > 1
  const maxBytes = 8 * 1024 * 1024
  const rights = untrack(() => input('rights')!)
  const removal = (i: number) => input(i ? 'remove' + (i - 1) : 'removePhoto')
  const description = (i: number) => (i ? 'description' + (i - 1) : 'alt')
  function snapshot() {
    return slots.map((slot, i) => {
      const file = slot.files?.[0]
      const removed = !!removal(i)?.checked
      return { file, removed, exists: !removed && !!(file || slot.dataset.src) }
    })
  }
  let photos = $state.raw(untrack(snapshot))
  let consent = $state(untrack(() => rights.dataset.needsConsent === 'true'))
  let confirmed = $state(untrack(() => rights.checked))
  let index = $state(
    untrack(() => {
      const requested = focusField.match(/(?:extra|description|remove)(\d+)$/)
      if (requested) return Number(requested[1]) + 1
      if (focusField) return 0
      const pending = photos.findIndex((p) => p.file || p.removed)
      if (pending >= 0) return pending
      return Math.max(
        0,
        photos.findIndex((p) => !p.exists),
      )
    }),
  )
  const empty = $derived(photos.findIndex((p) => !p.exists && !p.removed))
  const selected = $derived(photos[index])
  const prefix = $derived(language === 'de' ? '' : language + '-')
  const alt = $derived(input(prefix + description(index))!)
  const caption = $derived(input(prefix + 'caption')!)
  const invalid = $derived(photos.some((p) => p.file && (!p.file.size || p.file.size > maxBytes)))
  let missing = $state(false)
  $effect(() => {
    function refresh() {
      const next = snapshot()
      photos = next
      consent = rights.dataset.needsConsent === 'true'
      confirmed = rights.checked
      missing = next.some((p, i) => p.exists && !input(description(i))?.value.trim())
    }
    refresh()
    form.addEventListener('change', refresh)
    return () => form.removeEventListener('change', refresh)
  })
  function choose(files: FileList | null) {
    const target = slots[index]
    if (files) target.files = files
    else target.value = ''
    target.dispatchEvent(new Event('input', { bubbles: true }))
    target.dispatchEvent(new Event('change', { bubbles: true }))
  }
  function toggleRemoval(i: number) {
    const field = removal(i)
    if (!field) return
    if (photos[i].file) choose(null)
    assign(field, field.checked ? 'no' : 'yes')
  }
</script>

<section class="inlineEditor kaiWidget" aria-label="Fotogalerie" {@attach revealTab}>
  <strong
    >{multiple
      ? 'Fotogalerie · ' + photos.filter((p) => p.exists).length + ' von ' + slots.length + ' Fotos'
      : 'Titelbild der Geschichte'}</strong
  >
  <PhotoOrder {form} {busy} active={index} edit={multiple ? (i) => (index = i) : undefined} />
  {#each photos as photo, i (i)}
    {#if photo.removed}
      <button
        type="button"
        class="pill"
        disabled={busy}
        onclick={() => {
          toggleRemoval(i)
          index = i
        }}>Foto {i + 1} zurückholen</button
      >
    {/if}
  {/each}
  {#if empty >= 0 && index !== empty && multiple}
    <button class="pill" type="button" disabled={busy} onclick={() => (index = empty)}
      >Foto hinzufügen</button
    >
  {/if}
  {#if !selected.removed}
    {#key index}
      <label class="picker">
        {selected.file
          ? 'Anderes Foto auswählen'
          : selected.exists
            ? multiple
              ? 'Foto ' + (index + 1) + ' ersetzen'
              : 'Titelbild ersetzen'
            : index === 0
              ? 'Titelbild auswählen'
              : 'Galeriefoto auswählen'}
        <input
          type="file"
          accept={slots[index].accept}
          disabled={busy}
          onchange={(e) => choose(e.currentTarget.files)}
        />
      </label>
    {/key}
    <small>JPEG, PNG oder WebP · bis 8 MiB</small>
    {#if selected.file}
      <small>{selected.file.name}</small>
      <button type="button" class="pill" disabled={busy} onclick={() => choose(null)}
        >Dateiauswahl aufheben</button
      >
    {:else if removal(index)}
      <button type="button" class="pill" disabled={busy} onclick={() => toggleRemoval(index)}
        >{multiple ? 'Foto ' + (index + 1) : 'Titelbild'} entfernen</button
      >
    {/if}
  {/if}
  {#if photos.some((p) => p.exists)}
    <LanguagePicker bind:value={language} />
    {#key prefix + index}
      {#if selected.exists}
        <label
          >Alternativtext
          <textarea
            rows="2"
            placeholder="Was ist auf dem Foto zu sehen?"
            maxlength="300"
            disabled={busy}
            value={alt.value}
            oninput={(e) => assign(alt, e.currentTarget.value)}
          ></textarea>
        </label>
      {/if}
      <label
        >Bildunterschrift
        <textarea
          rows="2"
          maxlength="180"
          disabled={busy}
          value={caption.value}
          oninput={(e) => assign(caption, e.currentTarget.value)}
        ></textarea>
      </label>
    {/key}
  {/if}
  {#if invalid}<p role="alert">Bitte wähle eine gültige Datei bis 8 MiB.</p>{/if}
  {#if missing}<small>Bitte ergänze für jedes Foto den deutschen Alternativtext.</small>{/if}
  {#if consent}
    <label class="check"
      ><input
        type="checkbox"
        disabled={busy}
        checked={confirmed}
        onchange={(e) => assign(rights, e.currentTarget.checked ? 'yes' : 'no')}
      />Ich darf die ausgewählten Fotos veröffentlichen.</label
    >
  {/if}
  <button
    type="button"
    disabled={busy || invalid || missing || (consent && !confirmed)}
    onclick={submit}>Entwurf speichern und prüfen</button
  >
  <button type="button" class="pill" disabled={busy} onclick={back}
    >{multiple ? 'Alle Profilfelder' : 'Zurück zur Geschichte'}</button
  >
</section>

<style>
  section,
  label {
    display: grid;
    gap: 10px;
    min-width: 0;
    grid-template-columns: minmax(0, 1fr);
  }
  p {
    margin: 0;
  }
  .check {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .picker {
    position: relative;
    border: 1px dashed var(--kh-text-accent);
    color: var(--kh-text-accent);
    background: var(--kh-palette-mist);
    border-radius: 14px;
    min-height: 52px;
    place-items: center;
    font-weight: 800;
    cursor: pointer;
  }
  .picker:focus-within {
    outline: 3px solid currentColor;
    outline-offset: 3px;
  }
  .picker input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    cursor: pointer;
  }
  .pill {
    background: transparent;
    color: var(--kh-text-accent);
    border: 1px solid currentColor;
  }
  small {
    overflow-wrap: anywhere;
  }

  textarea {
    width: 100%;
    min-width: 0;
  }
  input[type='checkbox'] {
    width: 22px;
    height: 22px;
    flex: none;
    accent-color: var(--kh-text-accent);
  }
</style>
