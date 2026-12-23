<script lang="ts">
  import { onMount } from 'svelte'
  let { form }: { form: HTMLFormElement } = $props()
  let sections = $state.raw<HTMLElement[]>([])
  onMount(() => {
    sections = Array.from(form.querySelectorAll<HTMLElement>('h2,legend'))
  })
  function jump(control: HTMLSelectElement) {
    const heading = sections[control.selectedIndex - 1]
    if (!heading) return
    control.selectedIndex = 0
    heading.tabIndex = -1
    heading.focus({ preventScroll: true })
    heading.scrollIntoView({
      block: 'start',
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }
</script>

{#if sections.length > 1}
  <select aria-label="Zum Abschnitt" onchange={(e) => jump(e.currentTarget)}>
    <option value="">Zum Abschnitt …</option>
    {#each sections as heading, i (i)}<option value={i}>{heading.textContent}</option>{/each}
  </select>
{/if}

<style>
  select {
    font-size: 16px;
    min-height: 44px;
    background-color: white;
    font-weight: 700;
  }
</style>
