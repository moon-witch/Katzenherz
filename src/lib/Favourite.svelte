<script lang="ts">
  import Icon from './Icon.svelte'
  import { messages, type Locale } from './i18n'
  let {
    cat,
    locale,
    preview = false,
  }: {
    cat: { id: string; name: string | null; location: string; saved: boolean }
    locale: Locale
    preview?: boolean
  } = $props()
  let t = $derived(messages[locale])
</script>

<form method="POST">
  <input type="hidden" name="id" value={cat.id} />
  <button
    disabled={preview}
    aria-pressed={cat.saved}
    name={cat.saved ? 'remove' : 'save'}
    aria-label={[cat.saved ? t.remove : t.save, cat.name ?? t.colony, cat.location].join(' ')}
    ><Icon name="heart" filled={cat.saved} /></button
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
