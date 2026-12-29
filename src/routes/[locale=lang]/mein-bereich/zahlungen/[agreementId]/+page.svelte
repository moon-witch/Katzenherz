<script lang="ts">
  import { inbox } from '$lib/account/inbox'
  import PaymentSoon from '$lib/components/giving/PaymentSoon.svelte'
  import { enhance } from '$app/forms'
  function refresh(node: HTMLFormElement) {
    const action = enhance(node)
    return () => action.destroy()
  }
  import { stopLabel } from '$lib/account/coverage'
  import { giving, money, when } from '$lib/giving'
  let { data, form } = $props()
  let t = $derived(giving[data.locale]),
    plan = $derived(data.plan)
</script>

<div class="finance">
  <a class="back-link" href={data.prefix + '/mein-bereich/zahlungen'}>{t.billing}</a>
  <div class="split">
    <section>
      <h1>
        {plan.name} ·
        <em
          >{plan.state !== 'active'
            ? stopLabel(data.locale, plan.state, plan.stopKind)
            : plan.deadline
              ? t.failed
              : t.paid}</em
        >
      </h1>
    </section>
    <div class="paper">
      <h2>{money(data.locale, plan.amount, plan.currency)} · {plan.method}</h2>
      {#if plan.deadline && plan.recoverable}
        <p>{t.grace} {when(data.locale, plan.deadline)}</p>
        <PaymentSoon locale={data.locale} kind="resume" />
        <p>{t.overdue}</p>
        {#if plan.cancelAt}<p>
            {data.locale === 'en'
              ? 'Ends if unpaid'
              : data.locale === 'el'
                ? 'Λήξη χωρίς πληρωμή'
                : 'Ohne Zahlung endet die Patenschaft am'}
            {when(data.locale, plan.cancelAt)}
          </p>{/if}
        <p>
          <a href={data.prefix + '/mein-bereich/fragen?compose=team'}
            >{inbox[data.locale].write} →</a
          >
        </p>
        {#if plan.expired}<strong>{t.failed}</strong>{/if}
        <form method="post" {@attach refresh}>
          <input type="hidden" name="period" value={plan.period} /><button>{t.refresh} →</button>
        </form>
        {#if form?.checked}<p role="status">{t.pending}</p>{/if}
      {:else}
        <p role="status">
          {plan.state === 'active' ? t.next : t.until}
          {when(data.locale, plan.due)}
        </p>
      {/if}
    </div>
  </div>
</div>
