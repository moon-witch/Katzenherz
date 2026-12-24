<script lang="ts">
  import { messages, type Locale } from '$lib/i18n'
  let {
    fields,
    language,
    locale,
    heading,
  }: { heading?: string; fields: string[]; language: Locale; locale: Locale } = $props()
  let title = $derived(heading ?? fields[0])
  let split = $derived(title.includes(', ') ? title.indexOf(', ') + 1 : title.lastIndexOf(' '))
</script>

{#if language !== locale}<small>{messages[locale].fallback}</small>{/if}
<h1 lang={heading ? locale : language}>
  {split < 0 ? '' : title.slice(0, split)}
  <em class={{ phrase: title.includes(', ') }}>{title.slice(split + 1)}</em>
</h1>
<p lang={language}>{fields[1]}</p>

<style>
  .phrase {
    display: block;
  }
  p {
    max-width: 62ch;
    white-space: pre-line;
    font-size: var(--kh-size-lead);
  }
  @media (max-width: 760px) {
    .phrase {
      display: block;
    }
    p {
      font-size: 1rem;
    }
  }
  h1:lang(el) em {
    font-family: Georgia, serif;
    font-style: italic;
    font-size: 1em;
  }
</style>
