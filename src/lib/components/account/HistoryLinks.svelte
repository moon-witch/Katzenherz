<script lang="ts">
  import { page } from '$app/state'
  let { next, param = 'before' }: { next: string | null; param?: string } = $props()
  const labels = $derived(
    page.data.locale === 'en'
      ? ['Latest', 'Older entries']
      : page.data.locale === 'el'
        ? ['Πρόσφατες', 'Παλαιότερες εγγραφές']
        : ['Neueste', 'Ältere Einträge'],
  )
  function link(value: string | null) {
    const params = new URLSearchParams(page.url.search)
    params.delete(param)
    if (value) params.set(param, value)
    return page.url.pathname + '?' + params.toString()
  }
</script>

{#if page.url.searchParams.has(param)}<a href={link(null)}>← {labels[0]}</a>{/if}
{#if next}<a href={link(next)}>{labels[1]} →</a>{/if}
