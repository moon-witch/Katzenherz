<script lang="ts">
  import { languages, type Section } from './association'
  import type { Locale } from './i18n'
  let {
    section,
    language,
    version,
    enabled,
  }: { section: Section; language: Locale; version: string; enabled: boolean } = $props()
  let notes = $state(''),
    text = $state(''),
    problem = $state(''),
    busy = $state(false)
  async function ask() {
    if (busy) return
    busy = true
    text = problem = ''
    try {
      const response = await fetch('/api/admin/suggestions', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ section, language, version, notes, consent: true }),
      })
      if (response.ok) text = (await response.json()).text
      else
        problem =
          response.status === 409
            ? 'Seite geändert. Bitte neu laden.'
            : response.status === 429
              ? 'Bitte in zehn Minuten erneut versuchen.'
              : 'Kein Vorschlag verfügbar. Du kannst direkt weiterschreiben.'
    } catch {
      problem = 'Verbindung unterbrochen. Deine Eingaben bleiben hier.'
    } finally {
      busy = false
    }
  }
  function apply(button: HTMLButtonElement) {
    const field = button.form?.elements.namedItem('field1')
    if (field instanceof HTMLTextAreaElement) {
      field.value = text
      field.dispatchEvent(new Event('input', { bubbles: true }))
      field.focus()
    }
  }
</script>

<details>
  <summary>KI-Hilfe für die Einleitung · {languages[language]}</summary>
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
    {#if problem}<p role="alert">{problem}</p>{/if}
    {#if text}
      <p>
        Bitte prüfe alle Fakten. Das Ersetzen überschreibt deine aktuelle Einleitung im Formular.
      </p>
      <blockquote lang={language}>{text}</blockquote>
      <button type="button" onclick={(e) => apply(e.currentTarget)}
        >Einleitung durch Vorschlag ersetzen</button
      >
    {/if}
  {:else}<p>KI-Hilfe ist deaktiviert. Du kannst direkt weiterschreiben.</p>{/if}
</details>
