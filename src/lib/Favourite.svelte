<script lang="ts">
  import { placeName } from '$lib/places'
  import { invalidate } from '$app/navigation'
  import { enhance } from '$app/forms'
  import type { SubmitFunction } from '@sveltejs/kit'
  import Icon from './Icon.svelte'
  import { messages, type Locale } from './i18n'
  let {
    cat,
    locale,
    preview = false,
    onSaved,
  }: {
    cat: { id: string; name: string | null; location: string; saved: boolean }
    locale: Locale
    preview?: boolean
    onSaved?: () => void
  } = $props()
  let t = $derived(messages[locale])
  let pending = $state(false)
  let justSaved = $state(false)
  const submit: SubmitFunction = () => {
    const adding = !cat.saved
    pending = true
    justSaved = false
    return async ({ result, update }) => {
      try {
        if (result.type !== 'success') return await update({ reset: false })
        await invalidate('member:favourites')
        if (adding && cat.saved) {
          justSaved = true
          onSaved?.()
        }
      } finally {
        pending = false
      }
    }
  }
  function feedback(form: HTMLFormElement) {
    const action = enhance(form, submit)
    return () => action.destroy()
  }
</script>

<form method="POST" {@attach feedback}>
  <input type="hidden" name="id" value={cat.id} />
  <button
    class={{ justSaved }}
    disabled={preview || pending}
    aria-pressed={cat.saved}
    name={cat.saved ? 'remove' : 'save'}
    aria-label={[
      cat.saved ? t.remove : t.save,
      cat.name ?? t.colony,
      placeName(cat.location, locale),
    ].join(' ')}><Icon name="heart" filled={cat.saved} /></button
  >
</form>

<style>
  button {
    width: 44px;
    min-height: 44px;
    background: var(--kh-surface-photo);
    color: var(--kh-text-primary);
    display: grid;
    place-items: center;
    box-shadow: var(--kh-shadow-floating);
    padding: 0;
  }
  button:hover,
  button[aria-pressed='true'] {
    color: var(--kh-text-accent);
  }
  button:focus-visible {
    box-shadow: 0 0 0 3px white;
  }
</style>
