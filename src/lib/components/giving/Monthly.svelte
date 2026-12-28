<script lang="ts">
  import { priceText } from '$lib/giving'
  import {
    levels,
    contributionsCopy,
    donationAmount,
    minimum,
    recognition,
  } from '$lib/contribution'
  import { giving, price, money } from '$lib/giving'
  import { directCopy } from '$lib/direct'
  import type { Locale } from '$lib/i18n'
  import PublicName from './PublicName.svelte'
  let {
    currency,
    locale,
    initial,
    allowName = true,
    editing = false,
    stage = 'all',
  }: {
    currency: string
    locale: Locale
    initial: number
    allowName?: boolean
    editing?: boolean
    stage?: 'all' | 'selection' | 'payment'
  } = $props()
  const t = $derived(contributionsCopy[locale])
  let choice = $derived(levels.includes(initial) ? initial : 0)
  let custom = $derived(levels.includes(initial) ? '' : (initial / 100).toFixed(2))
  const amount = $derived(choice || donationAmount(custom) || 0)
  const formatted = $derived(money(locale, amount, currency))
</script>

<fieldset class="monthly-options">
  {#if stage === 'payment'}
    <input type="hidden" name="monthly" value={(initial / 100).toFixed(2)} />
  {:else}
    <legend>{t.title}</legend>
    {#each levels as value, i (value)}
      <label class="tier">
        <input type="radio" name="tier" {value} bind:group={choice} />
        <span
          ><b>{price(value / 100, currency)}</b> · {t.tiers[i][0]}<small>{t.tiers[i][1]}</small>
          {#if value === recognition}<small class="perk">{t.optional}</small>{/if}</span
        >
      </label>
    {/each}
    <label class="tier"
      ><input type="radio" name="tier" value={0} bind:group={choice} /><span>{t.custom}</span
      ></label
    >
    {#if choice === 0}
      <label class="custom workflow-enter"
        >{priceText(t.minimum, currency)}<input
          required
          inputmode="decimal"
          name="monthly"
          placeholder={currency}
          bind:value={custom}
          oninput={(e) =>
            e.currentTarget.setCustomValidity(
              (donationAmount(e.currentTarget.value) ?? 0) >= minimum
                ? ''
                : priceText(t.minimum, currency),
            )}
        /></label
      >
    {:else}<input type="hidden" name="monthly" value={choice / 100} />{/if}
    <p>{t.equal}</p>
  {/if}
  {#if stage !== 'selection'}
    {#if amount >= recognition && allowName}<PublicName {currency} {locale} />{/if}
    {#key amount}
      {#if amount >= minimum}
        <strong aria-live="polite"
          >{editing ? t.next + ' · ' : ''}{formatted} {directCopy(locale).month}</strong
        >
        <label class="agreement"
          ><input type="checkbox" required name="consent" value="yes" />{giving[
            locale
          ].consent.replace('{amount}', formatted)}</label
        >
      {/if}
    {/key}{/if}
</fieldset>

<style>
  .monthly-options {
    min-width: 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
    margin: 0;
    padding: 0;
    border: 0;
  }
  legend {
    font-weight: 750;
    font-size: var(--kh-size-lead);
    margin-bottom: 12px;
    padding: 0;
    max-width: 100%;
  }
  .tier,
  .agreement {
    display: flex;
    gap: 11px;
    align-items: flex-start;
    line-height: 1.4;
    cursor: pointer;
    min-width: 0;
  }
  .tier {
    padding: 13px;
    border: 1px solid #48564240;
    border-radius: 16px;
    background: var(--kh-palette-print);
    font-weight: 650;
    transition:
      background 0.22s,
      border-color 0.22s;
  }
  .tier:has(:checked) {
    background: var(--kh-palette-mist);
    border-color: var(--kh-text-accent);
  }
  .tier:hover {
    border-color: var(--kh-text-accent);
  }
  b,
  .perk {
    color: var(--kh-text-accent);
  }
  small,
  p,
  .custom {
    font-size: var(--kh-size-label);
    font-weight: 400;
    line-height: 1.5;
    display: block;
    margin: 4px 0;
  }
  .perk {
    font-weight: 650;
  }
  .tier input,
  .agreement input {
    width: 19px;
    height: 19px;
    min-height: 0;
    flex: none;
    margin: 2px 0 0;
    accent-color: var(--kh-text-accent);
  }
  .custom input {
    display: block;
    width: 100%;
    min-width: 0;
    margin-top: 6px;
  }
  .agreement {
    font-weight: 500;
  }
</style>
