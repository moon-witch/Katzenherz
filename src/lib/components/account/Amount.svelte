<script lang="ts">
  import { amountSwap } from '$lib/motion/amountSwap'
  import { money, giving, priceText } from '$lib/giving'
  import { contributionsCopy, donationAmount, minimum } from '$lib/contribution'
  import { confirmAction } from '$lib/navigation/confirmAction'
  import { enhance } from '$app/forms'
  import type { billing } from '$lib/server/payments/giving'
  import type { Locale } from '$lib/i18n'
  import Icon from '$lib/Icon.svelte'
  import { tick, untrack } from 'svelte'
  let {
    plan,
    locale,
    base,
  }: { plan: Awaited<ReturnType<typeof billing>>['plans'][number]; locale: Locale; base: string } =
    $props()
  let editing = $state(false),
    busy = $state(false),
    failed = $state(false),
    value = $state(untrack(() => String(plan.upcoming / 100)))
  let amount = $derived(donationAmount(value) ?? 0),
    t = $derived(contributionsCopy[locale])
  let save = $state<HTMLButtonElement>(),
    field = $state<HTMLInputElement>()
  const format = (n: number) => money(locale, n, plan.currency)
  function submit(form: HTMLFormElement) {
    const action = enhance(form, async ({ cancel }) => {
      if (busy || amount < minimum || amount === plan.upcoming) {
        cancel()
        return
      }
      busy = true
      failed = false
      const summary =
        (plan.name ?? plan.location) +
        ' · ' +
        format(plan.upcoming) +
        ' → ' +
        format(amount) +
        '. ' +
        giving[locale].consent.replace('{amount}', format(amount))
      if (!(await confirmAction(save ?? null, summary, t.save, locale))) {
        busy = false
        cancel()
        return
      }
      return async ({ result, update }) => {
        busy = false
        if (result.type === 'redirect') {
          editing = false
          await update()
        } else failed = true
      }
    })
    return () => action.destroy()
  }
</script>

<div class="amount-swap" {@attach amountSwap}>
  {#if !editing}
    <strong>{format(plan.current)}</strong>
    {#if plan.editable}<button
        class="edit"
        aria-label={t.edit}
        onclick={async () => {
          value = String(plan.upcoming / 100)
          failed = false
          editing = true
          await tick()
          field?.focus()
        }}><Icon name="pen" size={16} /></button
      >{/if}
  {:else}
    <form method="post" action={base + '/patenschaften?/update'} {@attach submit}>
      <input type="hidden" name="op" value="amount" /><input
        type="hidden"
        name="contract"
        value={plan.id}
      /><input type="hidden" name="animal" value={plan.animal} />
      <input type="hidden" name="period" value={plan.period} /><input
        type="hidden"
        name="expected"
        value={plan.upcoming}
      /><input type="hidden" name="consent" value="yes" />
      <input
        bind:this={field}
        bind:value
        name="monthly"
        inputmode="decimal"
        aria-label={t.edit}
        required
      />
      <button
        bind:this={save}
        aria-label={t.save}
        disabled={busy || amount < minimum || amount === plan.upcoming}
        ><Icon name="save" size={18} /></button
      >
      <button
        type="button"
        disabled={busy}
        aria-label={locale === 'en' ? 'Cancel' : locale === 'el' ? 'Ακύρωση' : 'Abbrechen'}
        onclick={() => (editing = false)}><Icon name="close" size={18} /></button
      >
    </form>
    {#if amount < minimum}<small>{priceText(t.minimum, plan.currency)}</small>{/if}
    {#if failed}<small role="alert">{t.error}</small>{/if}
  {/if}
</div>

<style>
  form {
    display: flex;
    gap: 2px;
    align-items: center;
  }
  form input {
    min-width: 0;
    width: 5rem;
    padding: 6px;
  }
  button,
  .edit {
    background: transparent;
    color: var(--kh-text-accent);
    padding: 5px;
    min-height: 36px;
    min-width: 36px;
    display: inline-grid;
    place-items: center;
    line-height: 1;
    width: auto;
    vertical-align: middle;
  }
  button:hover,
  .edit:hover {
    background: var(--kh-surface-private);
  }
</style>
