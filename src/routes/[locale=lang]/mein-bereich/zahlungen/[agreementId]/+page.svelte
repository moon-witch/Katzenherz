<script lang="ts">
  import { stopLabel } from '$lib/account/coverage'
  import { giving, money, when } from '$lib/giving'
  let { data, form } = $props()
  let t = $derived(giving[data.locale]),
    plan = $derived(data.plan)
  let info = $derived(
    data.locale === 'en'
      ? 'Checking your payment status won’t extend access to new posts.'
      : data.locale === 'el'
        ? 'Ο έλεγχος της πληρωμής δεν παρατείνει την πρόσβαση σε νέες αναρτήσεις.'
        : 'Wenn du den Zahlungsstatus prüfst, verlängert sich der Zugang zu neuen Beiträgen dadurch nicht.',
  )
</script>

<div class="finance">
  <a data-sveltekit-reload href={data.prefix + '/mein-bereich/zahlungen'}>← {t.billing}</a>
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
        <p>{info}</p>
        <p>{t.overdue}</p>
        {#if plan.expired}<strong>{t.failed}</strong>{/if}
        <form method="post">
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
