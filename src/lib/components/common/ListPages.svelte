<script lang="ts">
  import { searchSuffix } from '$lib/navigation/browse'
  import type { Locale } from '$lib/i18n'
  let {
    locale,
    total,
    size,
    values,
    base,
  }: { locale: Locale; total: number; size: number; values: Record<string, string>; base: string } =
    $props()
  let index = $derived(Number(values.page || 1))
  let labels = $derived(
    locale === 'el'
      ? ['Προηγούμενη σελίδα', 'Επόμενη σελίδα']
      : locale === 'en'
        ? ['Previous page', 'Next page']
        : ['Vorherige Seite', 'Nächste Seite'],
  )
  function href(n: number) {
    return base + searchSuffix({ ...values, page: String(n) })
  }
</script>

{#if index > 1 || total > size}
  <nav>
    {#if index > 1}<a rel="prev" href={href(index - 1)}>{labels[0]}</a>{/if}
    <span role="status">{index} / {Math.max(index, Math.ceil(total / size))}</span>
    {#if index * size < total}<a rel="next" href={href(index + 1)}>{labels[1]}</a>{/if}
  </nav>
{/if}

<style>
  nav {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 14px;
    margin-top: 28px;
  }
  a {
    padding: 10px 18px;
    min-height: 44px;
    border: 1px solid currentColor;
    border-radius: var(--kh-radius-pill);
    color: var(--kh-text-accent);
  }
</style>
