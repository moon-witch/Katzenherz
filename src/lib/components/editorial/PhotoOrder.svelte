<script lang="ts">
  import { assign } from '$lib/kai/guide'
  import { parsePhotoOrder, photoSlots } from '$lib/profile'
  let {
    form,
    busy,
    edit,
    active,
  }: { form: HTMLFormElement; busy: boolean; edit?: (slot: number) => void; active?: number } =
    $props()
  const input = (key: string) => form.elements.namedItem(key) as HTMLInputElement | null
  let photos = $state<{ slot: number; src: string; alt: string }[]>([])
  let message = $state('')
  $effect(() => {
    let urls: string[] = []
    function release() {
      urls.forEach((url) => URL.revokeObjectURL(url))
      urls = []
    }
    function refresh() {
      release()
      const order = parsePhotoOrder(input('photoOrder')?.value ?? null) ?? photoSlots
      photos = order.flatMap((slot) => {
        const node = input(slot ? 'extra' + (slot - 1) : 'photo')
        if (!node || input(slot ? 'remove' + (slot - 1) : 'removePhoto')?.checked) return []
        const file = node.files?.[0]
        const src = file ? URL.createObjectURL(file) : node.dataset.src
        if (!src) return []
        if (file) urls.push(src)
        return [
          {
            slot,
            src,
            alt: input(slot ? 'description' + (slot - 1) : 'alt')?.value || 'Foto ' + (slot + 1),
          },
        ]
      })
    }
    refresh()
    form.addEventListener('change', refresh)
    return () => {
      form.removeEventListener('change', refresh)
      release()
    }
  })
  function move(from: number, to: number) {
    const field = input('photoOrder')
    if (!field || busy || !photos[to]) return
    const sorted = photos.map((p) => p.slot)
    sorted.splice(to, 0, ...sorted.splice(from, 1))
    const number = photos[from].slot + 1
    assign(field, [...sorted, ...photoSlots.filter((i) => !sorted.includes(i))].join(','))
    message =
      to === 0
        ? 'Foto ' + number + ' ist das neue Titelbild.'
        : 'Foto auf Position ' + (to + 1) + ' verschoben.'
  }
</script>

{#if photos.length}
  <div class="arrange" aria-label="Fotoreihenfolge" role="group">
    {#each photos as shot, i (shot.slot)}
      <div class="shot">
        <img src={shot.src} alt={shot.alt} />
        <div>
          <strong>{i === 0 ? 'Titelbild' : 'Position ' + (i + 1)}</strong>
          {#if edit}<div class="actions">
              <button
                type="button"
                disabled={busy}
                aria-pressed={active === shot.slot}
                aria-label={'Foto ' + (shot.slot + 1) + ' bearbeiten'}
                onclick={() => edit?.(shot.slot)}>Bearbeiten</button
              >
            </div>{/if}
          {#if photos.length > 1}
            <small> · {shot.alt}</small>
            <div class="actions">
              {#if i}<button
                  type="button"
                  disabled={busy}
                  onclick={() => move(i, 0)}
                  aria-label={'Foto ' + (shot.slot + 1) + ' als Titelbild'}>Als Titelbild</button
                >{/if}
              {#if i > 1}<button
                  type="button"
                  disabled={busy}
                  onclick={() => move(i, i - 1)}
                  aria-label={'Foto ' + (shot.slot + 1) + ' nach oben'}>↑</button
                >{/if}
              {#if i < photos.length - 1}<button
                  type="button"
                  disabled={busy}
                  onclick={() => move(i, i + 1)}
                  aria-label={'Foto ' + (shot.slot + 1) + ' nach unten'}>↓</button
                >{/if}
            </div>
          {/if}
        </div>
      </div>
    {/each}
    {#if photos.length > 1}<small
        >Das erste Foto wird zum Titelbild. Die Bildbeschreibungen ziehen mit um. Prüfe auch die
        Bildunterschrift des Profils.</small
      >{/if}
    <span aria-live="polite">{message}</span>
  </div>
{/if}

<style>
  .arrange {
    overflow-wrap: anywhere;
    display: grid;
    gap: 8px;
    min-width: 0;
    container-type: inline-size;
  }
  .shot {
    display: grid;
    grid-template-columns: min(28%, 88px) minmax(0, 1fr);
    align-items: center;
    gap: 10px;
    border-bottom: 1px solid var(--kh-border-divider);
    padding-bottom: 8px;
  }
  .shot:only-of-type {
    grid-template-columns: min(46%, 142px) 1fr;
  }
  img {
    width: 100%;
    aspect-ratio: 1;
    object-fit: cover;
    border-radius: 12px;
  }
  small,
  span {
    font-size: var(--kh-size-small);
    line-height: 1.35;
    color: var(--kh-palette-fern);
  }
  small {
    overflow-wrap: anywhere;
  }
  span:empty {
    display: none;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    margin-top: 3px;
  }
  .actions button[aria-pressed='true'] {
    box-shadow: inset 0 0 0 2px currentColor;
  }
  .actions button {
    font-size: var(--kh-size-body);
    background: var(--kh-palette-mist);
    color: var(--kh-palette-pine);
    padding: 4px 9px;
    width: auto;
    min-width: 44px;
    min-height: 44px;
    border-radius: 12px;
  }
  .actions button:first-child:not(:last-child) {
    font-size: var(--kh-size-small);
  }
  .actions button:hover {
    color: white;
    background: var(--kh-palette-fern);
  }
</style>
