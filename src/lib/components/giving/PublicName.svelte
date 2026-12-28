<script lang="ts">
  import { priceText } from '$lib/giving'
  import { contributionsCopy, validName } from '$lib/contribution'
  import type { Locale } from '$lib/i18n'
  let {
    currency,
    locale,
    initial = '',
    required = false,
  }: { currency: string; locale: Locale; initial?: string; required?: boolean } = $props()
  const t = $derived(contributionsCopy[locale])
  let opted = $state(false)
  let name = $derived(initial)
</script>

<div class="recognition">
  <strong>{t.optional}</strong>
  <p>{priceText(t.explain, currency)}</p>
  <label class="opt"
    ><input
      type="checkbox"
      name="publish"
      value="yes"
      bind:checked={opted}
      {required}
    />{t.consent}</label
  >
  {#if opted}
    <label class="workflow-enter"
      >{t.display}<input
        type="text"
        name="display"
        autocomplete="off"
        maxlength="48"
        required
        bind:value={name}
        oninput={(e) =>
          e.currentTarget.setCustomValidity(validName(e.currentTarget.value) ? '' : t.invalid)}
      /></label
    >
    {#if validName(name)}
      <div class="preview workflow-enter">
        <small>{t.preview}</small><span>{t.thanks}, {name.trim()}!</span>
      </div>
    {:else if name}<small role="alert">{t.invalid}</small>{/if}
  {/if}
</div>

<style>
  .recognition {
    padding: 16px;
    border-radius: 18px;
    background: var(--kh-palette-petal);
    display: grid;
    gap: 12px;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .recognition p {
    margin: 0;
    font-size: var(--kh-size-label);
    line-height: 1.55;
  }
  .recognition .opt {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    font-weight: 600;
    cursor: pointer;
  }
  .opt input {
    width: 20px;
    height: 20px;
    min-height: 0;
    flex: none;
    accent-color: var(--kh-text-accent);
  }
  input[type='text'] {
    min-width: 0;
    width: 100%;
    margin-top: 6px;
  }
  .preview {
    display: grid;
    gap: 5px;
    text-align: center;
  }
  .preview span {
    font: 600 var(--kh-size-entry)/1.25 var(--kh-family-hand);
    color: var(--kh-text-accent);
  }
</style>
