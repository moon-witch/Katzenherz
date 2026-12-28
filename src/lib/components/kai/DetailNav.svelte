<script lang="ts">
  import { onMount } from 'svelte'
  let { form }: { form: HTMLFormElement } = $props()
  let sections = $state.raw<HTMLElement[]>([])
  onMount(() => {
    sections = Array.from(form.querySelectorAll<HTMLElement>('h2,legend'))
  })
  function jump(control: HTMLSelectElement) {
    if (!control.value) return
    const heading = sections[Number(control.value)]
    if (!heading) return
    control.selectedIndex = 0
    for (let node = heading.parentElement; node && node !== form; node = node.parentElement)
      if (node instanceof HTMLDetailsElement) node.open = true
    const container = control.closest('.taskcard')
    heading.tabIndex = -1
    heading.focus({ preventScroll: true })
    if (!container) return heading.scrollIntoView()
    container.scrollTo({
      top:
        container.scrollTop +
        heading.getBoundingClientRect().top -
        container.getBoundingClientRect().top -
        16,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }
</script>

{#if sections.length > 1}
  <select aria-label="Zum Abschnitt" onchange={(e) => jump(e.currentTarget)}>
    <option value="">Zum Abschnitt …</option>
    {#each sections as heading, i (i)}<option value={String(i)}>{heading.textContent}</option
      >{/each}
  </select>
{/if}

<style>
  select {
    font-size: var(--kh-size-body);
    min-height: 44px;
    padding: 8px;
    background-color: white;
    font-weight: 700;
  }
</style>
