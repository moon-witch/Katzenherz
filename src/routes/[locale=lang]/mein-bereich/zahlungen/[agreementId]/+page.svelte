<script lang="ts">
  import { inbox } from '$lib/account/inbox'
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
        <form method="post" {@attach refresh}>
          <input type="hidden" name="period" value={plan.period} /><button>{t.refresh} →</button>
        </form>
        {#if form?.checked}<p role="status">{t.pending}</p>{/if}
        <p>
          <a href={data.prefix + '/mein-bereich/fragen?compose=team'}
            >{inbox[data.locale].write} →</a
          >
        </p>
        <div class="dates">
          <p>{t.grace} <strong>{when(data.locale, plan.deadline)}</strong></p>
          {#if plan.cancelAt}<p>
              {data.locale === 'en'
                ? 'Ends if unpaid'
                : data.locale === 'el'
                  ? 'Λήξη χωρίς πληρωμή'
                  : 'Ohne Zahlung endet die Patenschaft am'}
              <strong>{when(data.locale, plan.cancelAt)}</strong>
            </p>{:else}<p>{t.overdue}</p>{/if}
        </div>
        <p>
          {data.locale === 'en'
            ? 'You can still read earlier updates and messages in your cat’s timeline. New posts will pause after the access date until payment is confirmed.'
            : data.locale === 'el'
              ? 'Οι παλιότερες ενημερώσεις και τα μηνύματα παραμένουν στο χρονολόγιο της γάτας σου. Μετά τη λήξη της πρόσβασης, οι νέες αναρτήσεις θα εμφανιστούν μόλις επιβεβαιωθεί η πληρωμή.'
              : 'Die bisherigen Nachrichten und Updates bleiben in deiner Timeline. Wenn dein Zugang pausiert, siehst du neue Beiträge wieder, sobald die Zahlung bestätigt ist.'}
        </p>
      {:else}
        <p role="status">
          {plan.state === 'active' ? t.next : t.until}
          {when(data.locale, plan.due)}
        </p>
      {/if}
    </div>
  </div>
</div>

<style>
  .dates {
    background: var(--kh-palette-mist);
    border-radius: 1.2rem;
    padding: 1rem;
    display: grid;
    gap: 0.7rem;
  }
  .dates p {
    text-wrap: balance;
    margin: 0;
  }
  .dates strong {
    display: block;
  }
</style>
