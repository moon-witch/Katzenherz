<script lang="ts">
  import { money, when } from '$lib/giving'
  let { data, form } = $props()
</script>

<div class="finance">
  <a href={'/' + data.locale + '/admin/beitraege'}>← Alle Beiträge</a>
  <h1>Vorgang <em>{data.item.id.slice(-8)}</em></h1>
  <p>{data.item.method} · {money(data.locale, data.item.rappen)} · {data.item.status}</p>
  {#if data.item.state === 'cancelling'}
    <p>{data.item.stopKind === 'revoke' ? 'Widerruf' : 'Kündigung'} · Bestätigung ausstehend</p>
    {#if data.item.retryable}<form method="POST">
        <button name="retry" value="stop">Erneut anfordern</button>
      </form>{/if}
  {/if}
  {#each data.events as event (event)}
    <section class="paper">
      <strong>{event.reference}</strong>
      <p>
        {when(data.locale, event.occurred)} · {event.kind} · {event.amount / 100}
        {event.currency} · {event.result ?? 'Bestätigung ausstehend'}
      </p>
      {#if event.reason}<p role="alert">Manuelle Prüfung erforderlich · {event.reason}</p>{/if}
      {#if event.checked}<p>Zuletzt geprüft · {when(data.locale, event.checked)}</p>{/if}
    </section>{/each}
  <p>Lokaler Abgleich ohne neue Abbuchung. Abweichungen bleiben zur Klärung offen.</p>
  <form method="POST"><button>Status erneut abgleichen</button></form>
  {#if form?.retry}<p role="status">Erneut eingeplant</p>{:else if form}<p role="status">
      {form.count} neue Ereignisse verarbeitet
    </p>{/if}
</div>
