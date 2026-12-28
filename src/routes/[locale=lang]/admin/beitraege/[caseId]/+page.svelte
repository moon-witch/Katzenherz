<script lang="ts">
  import { paymentLabel } from '$lib/kai/paymentLabel'
  import IdHint from '$lib/components/common/IdHint.svelte'
  import { states } from '$lib/account/noticeStates'
  import { money, when } from '$lib/giving'
  let { data, form } = $props()
</script>

<div class="finance">
  <h1>Vorgang <IdHint value={data.item.id} label="Vorgang" /></h1>
  <p>
    {data.item.method} · Ursprünglich {money(data.locale, data.item.rappen, data.item.currency)} · {paymentLabel(
      data.item.status,
    )}
  </p>
  {#if data.item.current_paid}<p>
      Zuletzt bezahlt · {money(data.locale, data.item.current_paid, data.item.currency)}
    </p>{/if}
  {#if data.item.upcoming}<p>
      {data.item.paused ? 'Einzug pausiert' : 'Nächster Beitrag'} · {money(
        data.locale,
        data.item.upcoming,
        data.item.currency,
      )}
    </p>{/if}
  {#if data.diagnostics}
    <p>
      {data.diagnostics.ledger.entries} Buchungen · Netto {money(
        data.locale,
        data.diagnostics.ledger.net,
      )} · Rückzahlungen {money(data.locale, data.diagnostics.ledger.refunds)}
    </p>
    {#if data.diagnostics.ledger.months.length}
      <details>
        <summary>Letzte Buchungsmonate · Netto</summary>
        {#each data.diagnostics.ledger.months as item (item.month)}<p>
            {item.month} · {money(data.locale, item.net)}
          </p>{/each}
      </details>
    {/if}
    {#if data.diagnostics.review.mismatches}
      <strong>{data.diagnostics.review.mismatches} abweichende Zahlungen</strong>
      {#each data.diagnostics.review.examples as issue (issue)}
        <p>
          Periode {issue.period} · erwartet {money(data.locale, issue.expected, data.item.currency)} ·
          eingegangen {money(data.locale, issue.received, data.item.currency)}
        </p>
      {/each}
    {/if}
  {/if}
  <div class="paper">
    {#each data.resolutions as record (record.id)}<p>
        Abgeschlossen am {when(data.locale, record.created)} · {record.reason}
      </p>{/each}
    {#if data.assistant && (data.item.releasable || data.item.unresolved)}
      <details>
        <summary>Prüfung abschliessen</summary>
        <form method="post">
          <input type="hidden" name="evidence" value={data.item.evidence} />
          <label
            >Grund und Belegreferenz ohne persönliche Daten<textarea
              required
              minlength="5"
              maxlength="500"
              name="reason"
            ></textarea></label
          >
          <label
            ><input required type="checkbox" name="verified" value="yes" />
            {data.item.releasable
              ? 'Ich habe beim Anbieter geprüft, dass keine Zahlung mehr offen ist und keine weitere Abbuchung erfolgen kann.'
              : data.item.paused
                ? 'Alle offenen Zahlungen sind geklärt. Der monatliche Einzug darf wieder starten.'
                : 'Ich habe alle offenen Vorgänge mit dem Anbieter abgeglichen.'}
          </label>
          <button
            name="resolve"
            value={data.item.releasable ? 'release' : data.item.paused ? 'resume' : 'reviewed'}
            >{data.item.releasable
              ? 'Vorgang schliessen und neuen Versuch erlauben'
              : data.item.paused
                ? 'Einzug wieder freigeben'
                : 'Prüfung abschliessen'}</button
          >
        </form>
      </details>
    {/if}
    {#if data.item.state === 'cancelling'}
      <p>{data.item.stopKind === 'revoke' ? 'Widerruf' : 'Kündigung'} · Bestätigung ausstehend</p>
      {#if data.item.retryable}{#if data.assistant}<form method="POST">
            <button name="retry" value="stop">Erneut anfordern</button>
          </form>{/if}{/if}
    {/if}
    {#if data.overdue}
      <p>Zahlungserinnerung · {states[data.overdue.state]}</p>
      {#if data.overdue.cancel_at && !data.item.paused}<p>
          Automatische Kündigung bei ausbleibender Zahlung am {when(
            data.locale,
            data.overdue.cancel_at,
          )}
        </p>
      {:else if ['failed', 'uncertain', 'suppressed'].includes(data.overdue.state)}<p role="alert">
          Versand prüfen. Ohne Versandbestätigung erfolgt keine automatische Kündigung.
        </p>{/if}
    {/if}
    {#if data.reminders.length}
      <section>
        <h2>Vorabhinweise</h2>
        {#each data.reminders as reminder (reminder.id)}
          <p>
            <strong>Geplante Zahlung am {when(data.locale, reminder.due)}</strong><br />
            Eingeplant am {when(data.locale, reminder.created)}<br />
            <span>{states[reminder.state]}</span>
          </p>
        {/each}
      </section>
    {/if}
    {#each data.events as event (event)}
      <section>
        <IdHint value={event.reference} label="Referenz" />
        <p>
          {when(data.locale, event.occurred)} · {paymentLabel(event.kind)} · {money(
            data.locale,
            event.amount,
            event.currency,
          )}
          {#if event.kind !== event.result}
            · {paymentLabel(event.result ?? 'pending')}{/if}
        </p>
        {#if event.reason && !event.resolution}<p role="alert">
            Manuelle Prüfung erforderlich · {paymentLabel(event.reason)}
          </p>{/if}
        {#if event.checked}<p>Zuletzt geprüft · {when(data.locale, event.checked)}</p>{/if}
      </section>{/each}
    <p>Lokaler Abgleich ohne neue Abbuchung. Abweichungen bleiben zur Klärung offen.</p>
    {#if data.assistant}<form method="POST"><button>Status erneut abgleichen</button></form>{/if}
    {#if form?.resolved}<p role="status">Prüfung abgeschlossen</p>{:else if form?.retry}<p
        role="status"
      >
        Erneut eingeplant
      </p>{:else if form}<p role="status">
        {form.count} neue Ereignisse verarbeitet
      </p>{/if}
  </div>
  <a href={data.prefix + '/admin/beitraege'}>Alle Beiträge →</a>
</div>

<style>
  .paper {
    margin-bottom: 1.5rem;
  }
  h2 {
    font:
      400 var(--kh-size-card)/1.1 Georgia,
      serif;
    letter-spacing: -0.04em;
    color: inherit;
  }
  section {
    border-bottom: 1px solid var(--kh-palette-cream);
    padding-block: 0.75rem;
  }
  section:first-child {
    padding-top: 0;
  }
  button {
    width: fit-content;
    padding-inline: 1.25rem;
  }
</style>
