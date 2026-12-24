<script lang="ts">
  import { assign, inputs, label, type Entry } from './guide'
  import { fieldLanguage } from './editorial'
  import type { Locale } from './i18n'
  let {
    form,
    language,
    busy,
    onapply,
  }: { form: HTMLFormElement; language: Locale; busy: boolean; onapply?: () => void } = $props()
  type Fix = { word: string; replacement: string; field: Entry; before: string; index: number }
  let fixes = $state.raw<Fix[]>([]),
    failed = $state(false),
    revision = $state(0)
  $effect(() => {
    const refresh = () => revision++
    form.addEventListener('input', refresh)
    return () => form.removeEventListener('input', refresh)
  })
  $effect(() => {
    void revision
    const lang = language
    const entries = inputs(form).filter(
      (f) =>
        /^(?:(?:en|de-CH|de|el)-)?(?:story|purpose|title|headline|alt|caption|videoAlt|transcript|description\d+|field\d+)$/.test(
          f.name,
        ) &&
        (/^field/.test(f.name) || fieldLanguage(f.name) === lang),
    )
    // Snapshot for one request only. Typing invalidates the entire lookup.
    // eslint-disable-next-line svelte/prefer-svelte-reactivity
    const found = new Map<string, Omit<Fix, 'replacement'>>()
    for (const field of entries)
      for (const match of field.value.matchAll(/\p{L}+/gu)) {
        const word = match[0]
        if (word.length >= 4 && word.length <= 20 && !found.has(word))
          found.set(word, { word, field, before: field.value, index: match.index })
      }
    fixes = []
    failed = false
    if (!found.size) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const r = await fetch('/api/admin/spelling', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ lang, words: [...found.keys()].slice(0, 1000) }),
          signal: controller.signal,
        })
        if (!r.ok) throw Error()
        const data: { word: string; replacement: string }[] = await r.json()
        if (!controller.signal.aborted)
          fixes = data.map(({ word, replacement }) => ({ ...found.get(word)!, replacement }))
      } catch {
        if (!controller.signal.aborted) failed = true
      }
    }, 650)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  })
  function apply({ field, word, index, before, replacement }: Fix) {
    if (field.value !== before || busy) return
    const text = before.slice(0, index) + replacement + before.slice(index + word.length)
    assign(field, text)
    const mirror = field
      .closest('.taskcard')
      ?.querySelector<HTMLInputElement | HTMLTextAreaElement>('[data-mirror="' + field.name + '"]')
    if (mirror) mirror.value = text
    onapply?.()
  }
</script>

{#if fixes.length}
  <section aria-label="Rechtschreibvorschläge">
    <strong>Rechtschreibung · Vorschau</strong>
    {#each fixes as fix (fix.word)}
      <button type="button" disabled={busy} onclick={() => apply(fix)}>
        <small>{label(fix.field)}</small><span
          ><del>{fix.word}</del> → <b>{fix.replacement}</b></span
        >Übernehmen
      </button>
    {/each}
  </section>
{:else if failed}<small>Rechtschreibprüfung gerade nicht verfügbar.</small>{/if}

<style>
  section {
    display: grid;
    gap: 8px;
    min-width: 0;
    background: var(--kh-palette-mist);
    padding: 12px;
    border-radius: 14px;
  }
  button {
    display: grid;
    gap: 4px;
    background: white;
    color: var(--kh-palette-berry);
    text-align: left;
    border: 1px solid var(--kh-border-divider);
    border-radius: 12px;
    white-space: normal;
    overflow-wrap: anywhere;
    padding: 10px;
    box-shadow: none;
  }
  small,
  span {
    color: var(--kh-palette-pine);
  }
</style>
