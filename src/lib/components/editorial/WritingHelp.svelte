<script lang="ts">
  import StoryChanges from './StoryChanges.svelte'
  import { languages, type Section } from '$lib/association'
  import type { Locale } from '$lib/i18n'
  let {
    section,
    language,
    version,
    enabled,
    task,
  }: {
    section: Section | 'update' | 'profile' | 'story' | 'campaign'
    task?: string
    language: Locale
    version: string
    enabled: boolean
  } = $props()
  let title = $state('')
  let structured = $derived(['profile', 'story', 'campaign'].includes(section))
  let notes = $state(''),
    text = $state(''),
    problem = $state(''),
    busy = $state(false)
  let controller: AbortController | undefined
  $effect(() => () => controller?.abort())
  let oldText = $state(''),
    oldTitle = $state('')
  function ask(event: MouseEvent & { currentTarget: HTMLButtonElement }) {
    const inputs = event.currentTarget.form?.elements
    const content = inputs?.namedItem(
      section === 'campaign' ? 'purpose' : task ? 'story' : 'field1',
    )
    const heading = inputs?.namedItem(section === 'profile' ? 'headline' : 'title')
    oldText = content instanceof HTMLTextAreaElement ? content.value : ''
    oldTitle = heading instanceof HTMLInputElement ? heading.value : ''
    void suggest()
  }
  async function suggest() {
    if (busy) return
    controller = new AbortController()
    busy = true
    text = problem = ''
    try {
      const response = await fetch('/api/admin/suggestions', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ section, task, language, version, notes, consent: true }),
      })
      if (response.ok) {
        const copy = await response.json()
        text = copy.text
        title = copy.title ?? ''
      } else
        problem =
          response.status === 409
            ? 'Seite geändert. Bitte neu laden.'
            : response.status === 429
              ? 'Bitte in zehn Minuten erneut versuchen.'
              : 'Kein Vorschlag verfügbar. Du kannst direkt weiterschreiben.'
    } catch {
      problem = controller.signal.aborted
        ? 'Vorschlag abgebrochen.'
        : 'Verbindung unterbrochen. Deine Eingaben bleiben hier.'
    } finally {
      busy = false
    }
  }
  function apply(button: HTMLButtonElement) {
    const field = button.form?.elements.namedItem(
      section === 'campaign' ? 'purpose' : task ? 'story' : 'field1',
    )
    const heading = button.form?.elements.namedItem(section === 'profile' ? 'headline' : 'title')
    if (title && heading instanceof HTMLInputElement) {
      heading.value = title
      heading.dispatchEvent(new Event('input', { bubbles: true }))
    }
    if (field instanceof HTMLTextAreaElement) {
      field.value = text
      field.dispatchEvent(new Event('input', { bubbles: true }))
      field.focus()
    }
  }
</script>

<details>
  <summary
    >{structured
      ? 'KI-Hilfe für Titel und Text'
      : task
        ? 'KI-Hilfe für die Nachricht'
        : 'KI-Hilfe für die Einleitung'} · {languages[language]}</summary
  >
  {#if enabled}
    <p>
      Nur öffentliche Fakten eingeben. Keine Namen, Kontaktdaten oder vertraulichen Angaben. Mit dem
      Klick sendest du diese Notizen, die Rubrik und die Sprache an OpenAI. Es entstehen API-Kosten.
    </p>
    <label
      >Notizen für OpenAI<textarea
        rows="3"
        maxlength="1200"
        bind:value={notes}
        disabled={busy}
        oninput={() => (text = '')}
      ></textarea></label
    >
    <button type="button" disabled={busy || notes.trim().length < 3} onclick={ask}
      >{busy ? 'Vorschlag wird erstellt …' : 'Notizen an OpenAI senden'}</button
    >
    {#if busy}<button type="button" onclick={() => controller?.abort()}>Abbrechen</button>{/if}
    {#if problem}<p role="alert">{problem}</p>{/if}
    {#if text}
      <p>
        Bitte prüfe alle Fakten. Das Ersetzen überschreibt {structured
          ? 'Titel und Text'
          : task
            ? 'die Nachricht'
            : 'die Einleitung'} im Formular.
      </p>
      <blockquote lang={language}>
        {#if title}<StoryChanges before={oldTitle} after={title} compact />{/if}
        <StoryChanges before={oldText} after={text} compact />
      </blockquote>
      <button type="button" onclick={(e) => apply(e.currentTarget)}
        >{structured ? 'Titel und Text' : task ? 'Nachricht' : 'Einleitung'} durch Vorschlag ersetzen</button
      >
    {/if}
  {:else}<p>KI-Hilfe ist deaktiviert. Du kannst direkt weiterschreiben.</p>{/if}
</details>
