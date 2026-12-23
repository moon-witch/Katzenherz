<script lang="ts">
  import { untrack } from 'svelte'
  import { extraPhotos } from './profile'
  import { assign } from './guide'
  import { revealTab } from './tabMotion'
  let {
    form,
    busy,
    back,
    submit,
  }: { form: HTMLFormElement; busy: boolean; back: () => void; submit: () => void } = $props()
  const input = (key: string) => form.elements.namedItem(key) as HTMLInputElement
  const slots = untrack(() => [input('photo'), ...extraPhotos.map((i) => input('extra' + i))])
  const maxBytes = 8 * 1024 * 1024
  const index = slots.findIndex((slot) => !slot.dataset.src)
  const target = slots[index]
  const description = untrack(() => input(index === 0 ? 'alt' : 'description' + (index - 1)))
  const rights = untrack(() => input('rights'))
  let file = $state<File | undefined>(target?.files?.[0])
  let alt = $state(description?.value ?? '')
  let confirmed = $state(rights.checked)
  let preview = $state('')
  $effect(() => {
    if (!file || file.size > maxBytes) return
    const url = URL.createObjectURL(file)
    preview = url
    return () => {
      URL.revokeObjectURL(url)
      preview = ''
    }
  })
  function choose(node: HTMLInputElement) {
    target.files = node.files
    file = node.files?.[0]
    confirmed = false
    target.dispatchEvent(new Event('input', { bubbles: true }))
    target.dispatchEvent(new Event('change', { bubbles: true }))
  }
</script>

<section class="inlineEditor kaiWidget" aria-label="Fotogalerie" {@attach revealTab}>
  <strong>Fotogalerie · {slots.filter((s) => s.dataset.src).length} von {slots.length} Fotos</strong
  >
  {#if index !== 0}
    <div class="strip">
      {#each slots as slot, i (slot.name)}
        {#if slot.dataset.src}<img
            src={slot.dataset.src}
            alt={i ? 'Galeriefoto ' + i : 'Titelbild'}
          />{/if}
      {/each}
    </div>
  {/if}
  {#if target}
    <p>
      {index === 0
        ? 'Dein erstes Foto wird das Titelbild. Danach kannst du weitere Fotos hinzufügen.'
        : 'Das Titelbild bleibt bestehen. Das neue Foto erscheint darunter in der Galerie.'}
    </p>
    <label class="picker">
      {file
        ? 'Anderes Foto auswählen'
        : index === 0
          ? 'Titelbild auswählen'
          : 'Galeriefoto auswählen'}
      <input
        type="file"
        accept={target.accept}
        disabled={busy}
        onchange={(e) => choose(e.currentTarget)}
      />
    </label>
    {#if file}<small>{file.name}</small>{/if}
    <small>JPEG, PNG oder WebP · bis 8 MiB</small>
    {#if file && file.size > maxBytes}<p role="alert">
        Das Foto ist zu gross. Bitte wähle ein kleineres Bild.
      </p>
    {:else if preview}<img class="preview" src={preview} alt={alt || 'Neues Foto'} />{/if}
    <label
      >Alternativtext
      <textarea
        rows="2"
        placeholder="Was ist auf dem Foto zu sehen?"
        maxlength="300"
        disabled={busy}
        value={alt}
        oninput={(e) => {
          alt = e.currentTarget.value
          assign(description, alt)
        }}
      ></textarea>
    </label>
    <label class="check"
      ><input
        type="checkbox"
        disabled={busy}
        checked={confirmed}
        onchange={(e) => {
          confirmed = e.currentTarget.checked
          assign(rights, confirmed ? 'yes' : 'no')
        }}
      />Ich darf alle Fotos veröffentlichen.</label
    >
    <button
      disabled={busy || !file?.size || file.size > maxBytes || !alt.trim() || !confirmed}
      onclick={submit}>Entwurf speichern und prüfen</button
    >
  {:else}
    <p>
      Die Galerie ist voll. Unter „Weitere Fotos und Bildtexte“ kannst du Fotos ersetzen oder
      entfernen.
    </p>
  {/if}
  <button class="pill" disabled={busy} onclick={back}>Alle Profilfelder</button>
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
  .strip,
  .check {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .strip img {
    width: min(60px, calc((100% - 32px) / 5));
    aspect-ratio: 1;
    object-fit: cover;
    border-radius: 8px;
  }
  .preview {
    width: 100%;
    max-height: 180px;
    object-fit: contain;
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
