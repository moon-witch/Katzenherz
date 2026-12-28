<script lang="ts">
  import { locales, type Locale } from '$lib/i18n'
  import { questions } from '$lib/account/questions'
  import { documents } from '$lib/account/documents'
  import { giving } from '$lib/giving'
  let {
    locale,
    settings,
    version,
    language = 'language',
  }: {
    locale: Locale
    settings: { locale: Locale; shared: boolean; personal: boolean; answers: boolean }
    version: string
    language?: string
  } = $props()
  const categories = ['shared', 'personal', 'answers'] as const
  let t = $derived(documents[locale])
</script>

<input type="hidden" name="version" value={version} />
<div class="preferences">
  {#each categories as key, i (key)}
    <label class="choice"
      ><input type="checkbox" name={key} checked={settings[key]} />{[
        giving[locale].updates,
        t.personal,
        questions[locale].answers,
      ][i]}</label
    >
  {/each}
</div>
<label
  >{t.language}<select name={language} value={settings.locale}>
    {#each locales as lang (lang)}<option {lang} value={lang}
        >{{ de: 'Deutsch', 'de-CH': 'Deutsch (Schweiz)', en: 'English', el: 'Ελληνικά' }[
          lang
        ]}</option
      >{/each}
  </select></label
>
<small>{t.privacy}</small>

<style>
  .preferences {
    display: grid;
    gap: 8px;
  }
  .choice {
    padding: 10px 12px;
    min-height: 48px;
    margin: 0;
    border-radius: 14px;
    cursor: pointer;
    font-weight: 650;
  }
  .choice:has(input:checked) {
    background: var(--kh-surface-private);
    border-color: var(--kh-border-divider);
  }
  label {
    font-size: var(--kh-size-body);
    font-weight: 750;
  }
  select {
    margin-top: 5px;
  }
  small {
    font-size: var(--kh-size-label);
    line-height: 1.45;
    color: var(--kh-text-secondary);
  }
</style>
