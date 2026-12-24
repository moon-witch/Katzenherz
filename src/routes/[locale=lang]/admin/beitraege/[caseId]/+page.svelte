<script lang="ts">
  import IdHint from '$lib/components/common/IdHint.svelte'
  import { states } from '$lib/account/noticeStates'
  import { money, when } from '$lib/giving'
  let { data, form } = $props()
</script>

<div class="finance">
  <h1>Vorgang <IdHint value={data.item.id} label="Vorgang" /></h1>
  <p>{data.item.method} · {money(data.locale, data.item.rappen)} · {data.item.status}</p>
  <div class="paper">
    {#if data.item.state === 'cancelling'}
      <p>{data.item.stopKind === 'revoke' ? 'Widerruf' : 'Kündigung'} · Bestätigung ausstehend</p>
      {#if data.item.retryable}{#if data.assistant}<form method="POST">
            <button name="retry" value="stop">Erneut anfordern</button>
          </form>{/if}{/if}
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
          {when(data.locale, event.occurred)} · {event.kind} · {event.amount / 100}
          {event.currency} · {event.result ?? 'Bestätigung ausstehend'}
        </p>
        {#if event.reason}<p role="alert">Manuelle Prüfung erforderlich · {event.reason}</p>{/if}
        {#if event.checked}<p>Zuletzt geprüft · {when(data.locale, event.checked)}</p>{/if}
      </section>{/each}
    <p>Lokaler Abgleich ohne neue Abbuchung. Abweichungen bleiben zur Klärung offen.</p>
    {#if data.assistant}<form method="POST"><button>Status erneut abgleichen</button></form>{/if}
    {#if form?.retry}<p role="status">Erneut eingeplant</p>{:else if form}<p role="status">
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
      400 2rem/1.1 Georgia,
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
