<script lang="ts">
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
      {#if data.simulation}<p>{t.local}</p>{/if}
    </section>
    <div class="paper">
      <h2>{money(data.locale, plan.amount, plan.currency)} · {plan.method}</h2>
      {#if plan.deadline && plan.recoverable}
        <p>{t.grace} {when(data.locale, plan.deadline)}</p>
        <button type="button" disabled
          >{data.locale === 'en'
            ? 'Pay now and resume sponsorship · coming soon'
            : data.locale === 'el'
              ? 'Πληρωμή και συνέχιση αναδοχής · σύντομα'
              : 'Jetzt bezahlen und Patenschaft fortsetzen · bald verfügbar'}</button
        >
        <p>{t.overdue}</p>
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
