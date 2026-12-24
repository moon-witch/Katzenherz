<script lang="ts">
  import { assign, inputs, type Entry } from '$lib/kai/guide'
  import { fieldLanguage } from '$lib/editorial/editorial'
  import { wordBoxes } from '$lib/editorial/spellLayout'
  import Hint from '$lib/components/common/Hint.svelte'
  import type { Locale } from '$lib/i18n'
  let {
    form,
    language,
    busy,
    onapply,
  }: { form: HTMLFormElement; language: Locale; busy: boolean; onapply?: () => void } = $props()
  type Fix = { word: string; replacement: string; index: number }
  let anchor: HTMLSpanElement
  let marks = $state.raw<{ fix: Fix; style: string }[]>([])
  let failure = $state('')
  let selected = $state.raw<Entry>()
  // A guided step is already complete by the time the summary mounts.
  $effect(() => {
    if (!selected && form.closest('.taskcard')?.querySelector('.summary [data-copy]'))
      selected = inputs(form).find((f) => /^(story|purpose|field1)$/.test(f.name) && f.value)
  })
  let revision = $state(0)
  $effect(() => {
    const refresh = (e: Event) => {
      const el = e.target
      if (
        el instanceof HTMLInputElement ||
        el instanceof HTMLTextAreaElement ||
        el instanceof HTMLSelectElement
      ) {
        selected = el
        revision++
      }
    }
    form.addEventListener('input', refresh)
    return () => form.removeEventListener('input', refresh)
  })
  $effect(() => {
    void revision
    const lang = language
    const task = form.closest('.taskcard')
    const field = selected
    marks = []
    failure = ''
    if (
      !field ||
      !task ||
      !/^(?:(?:en|de-CH|de|el)-)?(?:story|purpose|title|headline|alt|caption|videoAlt|transcript|description\d+|field\d+)$/.test(
        field.name,
      ) ||
      (!field.name.startsWith('field') && fieldLanguage(field.name) !== lang)
    )
      return
    const text = field.value
    if (text.trim().length < 3 || text.length > 10000 || /@|https?:|www\./i.test(text)) return
    const recipient = form.elements.namedItem('recipient')
    if (recipient && new FormData(form).get('recipient') !== 'shared') return
    const mirror =
      task.querySelector<HTMLElement>(
        '[data-mirror="' + field.name + '"],[data-copy="' + field.name + '"]',
      ) ?? field
    if (mirror === field && !mirror.getClientRects().length) return
    const controller = new AbortController()
    const signal = controller.signal
    const watcher = new ResizeObserver(() => layout())
    let fixes: Fix[] = []
    function layout() {
      if (signal.aborted || !anchor) return
      const origin = anchor.getBoundingClientRect()
      marks = fixes.flatMap((fix) =>
        wordBoxes(mirror, text, fix.index, fix.word.length).map((b) => ({
          fix,
          style:
            'left:' +
            (b.x - origin.left) +
            'px;top:' +
            (b.y - origin.top) +
            'px;width:' +
            b.width +
            'px;height:' +
            b.height +
            'px',
        })),
      )
    }
    const timer = setTimeout(async () => {
      try {
        const data = new FormData(form)
        const r = await fetch('/api/admin/spelling', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            lang,
            text,
            ...(recipient ? { task: data.get('id'), version: data.get('version') ?? '' } : {}),
          }),
          signal,
        })
        if (r.status === 503 || r.status === 400) return
        if (!r.ok) throw Error()
        fixes = await r.json()
        if (signal.aborted || text !== field.value) return
        watcher.observe(mirror)
        watcher.observe(task)
        mirror.addEventListener('scroll', layout, { signal })
        layout()
      } catch {
        if (!signal.aborted) failure = 'KI-Prüfung gerade nicht verfügbar.'
      }
    }, 1600)
    return () => {
      clearTimeout(timer)
      controller.abort()
      watcher.disconnect()
    }
  })
  function apply(fix: Fix) {
    const field = selected
    if (!field || busy) return
    const { index, word, replacement } = fix
    const before = field.value
    if (before.slice(index, index + word.length) !== word) return
    const text = before.slice(0, index) + replacement + before.slice(index + word.length)
    assign(field, text)
    const mirror = field
      .closest('.taskcard')
      ?.querySelector<HTMLInputElement | HTMLTextAreaElement>('[data-mirror="' + field.name + '"]')
    if (mirror) mirror.value = text
    onapply?.()
  }
</script>

<span class="marks" bind:this={anchor}>
  {#each marks as mark, i (i)}
    <Hint label={'Vorschlag für ' + mark.fix.word} mark style={mark.style}>
      {#snippet children(close)}
        <span>{mark.fix.word}</span><button
          type="button"
          disabled={busy}
          onclick={() => {
            close()
            apply(mark.fix)
          }}>{mark.fix.replacement} übernehmen</button
        >
      {/snippet}
    </Hint>
  {/each}
</span>
{#if failure}<small>{failure}</small>{/if}

<style>
  .marks {
    position: absolute;
    width: 0;
    height: 0;
    pointer-events: none;
    z-index: 4;
  }
</style>
