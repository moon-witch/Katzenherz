<script lang="ts">
  import type { Post } from '$lib/account/updates'
  let {
    draft,
  }: {
    draft: (Pick<Post, 'id' | 'image' | 'video'> & { content: Pick<Post['content'], 'alt'> }) | null
  } = $props()
  let camera: HTMLInputElement
  let photo: HTMLInputElement
  let video: HTMLInputElement
  let picture = $state<File>()
  let clip = $state<File>()
  let removePhoto = $state(false)
  let removeVideo = $state(false)
  let preview = $state('')
  $effect(() => {
    const src = picture ? URL.createObjectURL(picture) : ''
    preview = src
    return () => {
      if (src) URL.revokeObjectURL(src)
    }
  })
  function pick(input: HTMLInputElement, other?: HTMLInputElement) {
    const file = input.files?.[0]
    if (!file) return
    input.setCustomValidity(file.size > 8 * 1024 * 1024 ? 'Bitte eine Datei bis 8 MiB wählen.' : '')
    if (other) {
      other.value = ''
      other.setCustomValidity('')
      picture = file
      removePhoto = false
    } else {
      clip = file
      removeVideo = false
    }
  }
  function clearPhoto() {
    for (const input of [photo, camera]) {
      input.value = ''
      input.setCustomValidity('')
    }
    picture = undefined
    photo.dispatchEvent(new Event('change', { bubbles: true }))
  }
  function clearVideo() {
    video.value = ''
    video.setCustomValidity('')
    clip = undefined
    video.dispatchEvent(new Event('change', { bubbles: true }))
  }
</script>

<fieldset>
  <legend>Foto und Video</legend>
  <small
    >Je eine Datei bis 8 MiB. Fotos als JPEG, PNG oder WebP. Videos bis 60 Sekunden als MP4, MOV
    oder WebM.</small
  >
  <div class="pickers">
    <label
      >Kamera<input
        bind:this={camera}
        name="camera"
        type="file"
        capture="environment"
        accept="image/jpeg,image/png,image/webp"
        onchange={() => pick(camera, photo)}
      /></label
    >
    <label
      >Fotos<input
        bind:this={photo}
        name="photo"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onchange={() => pick(photo, camera)}
      /></label
    >
    <label
      >Videos<input
        bind:this={video}
        name="video"
        type="file"
        accept="video/mp4,video/webm,video/quicktime"
        onchange={() => pick(video)}
      /></label
    >
  </div>
  {#if picture}
    <img src={preview} alt="Ausgewähltes Foto" />
    <button type="button" onclick={clearPhoto}>Fotoauswahl aufheben</button>
  {:else if draft?.image}
    <img src={'/api/updates/' + draft.id + '?preview=1'} alt={draft.content.alt} />
    <label class="choice"
      ><input name="removePhoto" type="checkbox" bind:checked={removePhoto} />Foto entfernen</label
    >
  {/if}
  {#if clip}
    <button type="button" onclick={clearVideo}>Videoauswahl aufheben</button>
  {:else if draft?.video}
    <label class="choice"
      ><input name="removeVideo" type="checkbox" bind:checked={removeVideo} />Video entfernen</label
    >
  {/if}
  <p aria-live="polite">
    {#if picture}{picture.name}{/if}
    {#if clip}{clip.name}{/if}
  </p>
  {#if [picture, clip].some((file) => file && file.size > 8 * 1024 * 1024)}<p role="alert">
      Bitte eine Datei bis 8 MiB wählen.
    </p>{/if}
</fieldset>

<style>
  fieldset {
    min-width: 0;
    margin: 0;
    padding: 0;
    border: 0;
  }
  legend {
    font-weight: 900;
  }
  .pickers {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin: 12px 0;
  }
  .pickers label {
    position: relative;
    display: grid;
    place-items: center;
    min-height: 48px;
    flex: 1;
    background: var(--kh-palette-cream);
    border-radius: 16px;
    padding: 8px;
    font-weight: 800;
    min-width: 74px;
  }
  .pickers label:focus-within {
    outline: 3px solid var(--kh-border-focus);
  }
  input[type='file'] {
    position: absolute;
    inset: 0;
    height: 100%;
    opacity: 0;
    cursor: pointer;
  }
  img {
    width: 100%;
    max-height: 30dvh;
    object-fit: contain;
  }
  button {
    color: var(--kh-palette-rose);
    background: white;
  }
</style>
