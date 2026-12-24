<script lang="ts">
  import Hint from './Hint.svelte'
  let { value, label = 'Kennung' }: { value: string; label?: string } = $props()
  let result = $state('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      result = 'Kopiert ✓'
    } catch {
      result = 'Bitte manuell kopieren'
    }
  }
</script>

<Hint label={label + ' anzeigen'}>
  <b>{label}</b>
  <code>{value}</code>
  <button type="button" onclick={copy}>{result || 'Kopieren'}</button>
</Hint>

<style>
  code {
    user-select: all;
    white-space: normal;
    overflow-wrap: anywhere;
  }
</style>
