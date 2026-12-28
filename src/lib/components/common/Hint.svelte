<script lang="ts">
  import { onDestroy, tick, type Snippet } from 'svelte'
  let {
    label,
    trigger,
    children,
    style = '',
    mark = false,
  }: {
    label: string
    trigger?: Snippet
    children: Snippet<[() => void]>
    style?: string
    mark?: boolean
  } = $props()
  let button: HTMLButtonElement, panel: HTMLSpanElement
  let shown = $state(false),
    pinned = false
  let timer: ReturnType<typeof setTimeout>
  const id = $props.id()
  function close() {
    clearTimeout(timer)
    pinned = false
    shown = false
    panel?.hidePopover()
  }
  function later() {
    clearTimeout(timer)
    if (!pinned) timer = setTimeout(close, 250)
  }
  async function open() {
    clearTimeout(timer)
    if (shown) return
    panel.showPopover()
    shown = true
    await tick()
    position()
  }
  function position() {
    if (!shown) return
    const r = button.getBoundingClientRect()
    const w = panel.offsetWidth,
      h = panel.offsetHeight
    panel.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + (r.width - w) / 2)) + 'px'
    panel.style.top =
      Math.max(8, r.bottom + h + 14 > innerHeight ? r.top - h - 5 : r.bottom + 5) + 'px'
  }
  async function toggle() {
    if (pinned) return close()
    open()
    pinned = true
    await tick()
    panel.querySelector('button')?.focus({ preventScroll: true })
  }
  $effect(() => {
    if (!shown) return
    const events = new AbortController()
    const signal = events.signal
    function outside(e: Event) {
      if (e.target instanceof Node && !panel.contains(e.target) && !button.contains(e.target))
        close()
    }
    document.addEventListener('pointerdown', outside, { signal })
    document.addEventListener('focusin', outside, { signal })
    document.addEventListener('scroll', position, { signal, capture: true })
    document.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape') {
          e.preventDefault()
          e.stopPropagation()
          close()
          button.focus({ preventScroll: true })
        }
      },
      { capture: true, signal },
    )
    window.addEventListener('resize', close, { signal })
    return () => events.abort()
  })
  onDestroy(() => clearTimeout(timer))
</script>

<button
  type="button"
  class={['hint', { mark }]}
  {style}
  aria-label={label}
  aria-controls={id}
  aria-expanded={shown}
  bind:this={button}
  onpointerenter={(e) => {
    if (e.pointerType === 'mouse') open()
  }}
  onpointerleave={later}
  onclick={toggle}
  >{#if trigger}{@render trigger()}{:else if !mark}ID{/if}</button
>
<span
  role="group"
  popover="manual"
  {id}
  bind:this={panel}
  onpointerenter={() => clearTimeout(timer)}
  onpointerleave={later}
>
  {#if shown}{@render children(close)}{/if}
</span>

<style>
  button.hint.hint {
    display: inline-grid;
    place-items: center;
    vertical-align: middle;
    min-width: 32px;
    min-height: 32px;
    width: auto;
    height: auto;
    border: 0;
    border-radius: 8px;
    font: 800 var(--kh-size-dock)/1 var(--kh-family-body, sans-serif);
    color: var(--kh-palette-fern);
    background: var(--kh-palette-mist);
    box-shadow: none;
    padding: 3px;
    margin: 0 3px;
    cursor: pointer;
  }
  button.hint.hint.mark {
    position: absolute;
    pointer-events: auto;
    z-index: 5;
    min-width: 0;
    min-height: 0;
    padding: 0;
    margin: 0;
    border-radius: 2px;
    background: #b2375614;
    border-bottom: 2px dotted var(--kh-palette-rose);
  }
  button.hint:hover,
  button.hint[aria-expanded='true'] {
    color: white;
    background: var(--kh-palette-fern);
  }
  span[popover] {
    pointer-events: auto;
    position: fixed;
    inset: auto;
    margin: 0;
    box-sizing: border-box;
    max-width: min(310px, calc(100vw - 16px));
    background: white;
    color: var(--kh-palette-pine);
    border: 1px solid var(--kh-border-divider);
    border-radius: 14px;
    box-shadow: 0 6px 22px #26372926;
    padding: 12px;
    overflow-wrap: anywhere;
    white-space: normal;
    text-align: left;
    font: 600 var(--kh-size-label)/1.45 var(--kh-family-body, sans-serif);
  }
  span:popover-open {
    display: grid;
    gap: 6px;
  }
  span[popover] :global(button) {
    min-height: 42px;
    width: 100%;
    padding: 6px 12px;
    font-size: var(--kh-size-label);
    white-space: normal;
  }
</style>
