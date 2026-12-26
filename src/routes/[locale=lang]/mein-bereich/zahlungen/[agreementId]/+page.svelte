<script lang="ts">
  import { stopLabel } from '$lib/account/coverage'
  import { giving, money, when } from '$lib/giving'
  let { data, form } = $props()
  let t = $derived(giving[data.locale]),
    plan = $derived(data.plan)
  let info = $derived(
    data.locale === 'en'
      ? 'Further attempts do not extend the deadline. Afterwards only paid periods count.'
      : data.locale === 'el'
        ? 'Η προθεσμία δεν παρατείνεται. Μετά ισχύουν μόνο πληρωμένες περίοδοι.'
        : 'Weitere Versuche verlängern die Frist nicht. Danach zählen nur bezahlte Zeiträume.',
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
      <p>{t.local}</p>
    </section>
    <div class="paper">
      <h2>{money(data.locale, plan.amount)} · {plan.method}</h2>
      {#if plan.deadline && plan.recoverable}
        <p>{t.grace} {when(data.locale, plan.deadline)}</p>
        <p>{info}</p>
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
