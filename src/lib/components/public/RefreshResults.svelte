<script lang="ts">
  import { goto } from '$app/navigation'
  import { page } from '$app/state'
  let { href, selector }: { href: string; selector: string } = $props()
  let pending = $state(false)
  const label = $derived(
    page.data.locale === 'en'
      ? 'Results changed · Refresh'
      : page.data.locale === 'el'
        ? 'Τα αποτελέσματα άλλαξαν · Ανανέωση'
        : 'Liste geändert · Aktualisieren',
  )
  async function refresh() {
    const near = Array.from(document.querySelectorAll<HTMLElement>(selector), (el) => ({
      id: el.id,
      top: el.getBoundingClientRect().top,
    }))
      .filter((r) => r.id)
      .sort((a, b) => Math.abs(a.top) - Math.abs(b.top))
    pending = true
    try {
      await goto(href + '#results', { replaceState: true, noScroll: true, invalidateAll: true })
      for (const { id, top } of near) {
        const current = document.getElementById(id)
        if (!current) continue
        window.scrollBy({ top: current.getBoundingClientRect().top - top, behavior: 'instant' })
        break
      }
    } finally {
      pending = false
    }
  }
</script>

<button disabled={pending} onclick={refresh}>{label}</button>
