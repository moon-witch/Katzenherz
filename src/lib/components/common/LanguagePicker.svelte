<script lang="ts">
  import { languages } from '$lib/association'
  import { locales, type Locale } from '$lib/i18n'
  let { value = $bindable(), changed = [] }: { value: Locale; changed?: readonly Locale[] } =
    $props()
</script>

<label
  >Sprache
  <select aria-label="Sprache der Fassung" bind:value>
    {#each locales as lang (lang)}<option value={lang}
        >{languages[lang]}{changed.includes(lang) ? ' · geändert' : ''}</option
      >{/each}
  </select></label
>

<style>
  label {
    display: grid;
    gap: 4px;
    font-size: var(--kh-size-small);
    font-weight: 750;
    margin: 0 0 12px;
  }
  select {
    width: 100%;
    min-height: 46px;
    font-size: var(--kh-size-body);
    color: var(--kh-palette-pine);
    background-color: white;
  }
</style>
