<script lang="ts">
  import { snippet } from '$lib/search'
  import type { Locale } from '$lib/i18n'
  let {
    heading,
    body,
    language,
    propose,
  }: { heading: string; body: string; language: Locale; propose?: () => void } = $props()
  let text = $derived(snippet(heading, body))
</script>

{#if heading && body}
  <details class="snippet">
    <summary>Vorschau für Suche & Teilen</summary>
    <div lang={language}>
      <strong>{text.title}</strong>
      <p>{text.description}</p>
    </div>
    {#if heading.length > 68}<small>Der Titel wird gekürzt. Nenne das Wichtigste zuerst.</small
      >{/if}
    <small
      >Der Einstieg liefert die Kurzbeschreibung. Wer oder was steht im Mittelpunkt? Was ist vor Ort
      passiert? Prüfe Namen, Zahlen und Quellen.</small
    >
    {#if propose}
      <button type="button" onclick={propose}>Klareren Einstieg vorschlagen</button>
      <small
        >Sendet Titel und ersten Satz an OpenAI. Bitte vorher auf persönliche Angaben prüfen.</small
      >
    {/if}
  </details>
{/if}

<style>
  .snippet {
    margin: 8px 0;
    border-radius: 14px;
    background: var(--kh-palette-mist);
    color: var(--kh-palette-fern);
    overflow-wrap: anywhere;
    line-height: 1.45;
    text-align: left;
  }
  summary {
    padding: 12px;
    min-height: 44px;
    font-weight: 800;
    cursor: pointer;
    font-size: var(--kh-size-label);
  }
  div {
    padding: 12px;
    background: white;
    margin: 0 10px;
    border-radius: 10px;
    font-size: var(--kh-size-label);
  }
  strong {
    color: var(--kh-palette-berry);
  }
  p {
    margin: 4px 0 0;
  }
  small {
    display: block;
    padding: 10px 12px;
    font-size: var(--kh-size-small);
  }
  button {
    white-space: normal;
    min-height: 44px;
  }
</style>
