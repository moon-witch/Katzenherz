<script lang="ts">
  let {
    photo = false,
    video = false,
    confirmed = false,
    recipient,
    mandatory = false,
    memorial = false,
  }: {
    photo?: boolean
    video?: boolean
    confirmed?: boolean
    recipient?: string
    mandatory?: boolean
    memorial?: boolean
  } = $props()

  // Keep the control mounted so Kai and the detailed form read the same live state.
  function watch(box: HTMLInputElement) {
    const form = box.form!
    const get = (name: string) => form.elements.namedItem(name) as HTMLInputElement | null
    function sync(event?: Event) {
      const changed = event?.target
      const upload = [...form.querySelectorAll<HTMLInputElement>('input[type=file]')].some(
        (input) => input.files?.[0]?.size,
      )
      const selected = memorial ? get('photo')?.checked : photo && !get('removePhoto')?.checked
      const retained = selected || (video && !get('removeVideo')?.checked)
      const moved = recipient !== undefined && recipient !== get('recipient')?.value
      const needed = upload || (!!retained && (!confirmed || moved))
      if (
        !needed ||
        (changed instanceof HTMLInputElement && changed.type === 'file') ||
        (changed instanceof HTMLSelectElement && changed.name === 'recipient')
      )
        box.checked = false
      box.dataset.needsConsent = String(needed)
      box.labels![0].hidden = !needed
      box.required = needed && mandatory
    }
    sync()
    form.addEventListener('change', sync)
    return () => form.removeEventListener('change', sync)
  }
</script>

<label class="choice" hidden>
  <input type="checkbox" name="rights" value="yes" {@attach watch} />
  {memorial
    ? 'Ich darf das Foto auf der Gedenkseite veröffentlichen.'
    : 'Ich darf die ausgewählten Fotos oder Videos verwenden.'}
</label>

<style>
  label[hidden] {
    display: none;
  }
</style>
