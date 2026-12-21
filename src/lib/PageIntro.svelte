<script lang="ts">
  import { messages, type Locale } from './i18n'
  let { fields, language, locale }: { fields: string[]; language: Locale; locale: Locale } =
    $props()
  let title = $derived(fields[0])
  let split = $derived(title.lastIndexOf(' '))
</script>

{#if language !== locale}<small>{messages[locale].fallback}</small>{/if}
<h1 lang={language}>{split < 0 ? '' : title.slice(0, split)} <em>{title.slice(split + 1)}</em></h1>
<p lang={language}>{fields[1]}</p>

<style>
  p {
    max-width: 62ch;
    white-space: pre-line;
    font-size: 1.16rem;
  }
  h1:lang(el) em {
    font-family: Georgia, serif;
    font-style: italic;
    font-size: 1em;
  }
</style>
