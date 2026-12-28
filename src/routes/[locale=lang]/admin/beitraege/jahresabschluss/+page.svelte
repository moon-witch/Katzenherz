<script lang="ts">
  import type { PageProps } from './$types'
  import { matchesWords } from '$lib/kai/capabilities'
  import { money } from '$lib/giving'
  let { data, form }: PageProps = $props()
  let query = $state('')
  let flagged = $state(false)
  const rows = $derived(
    data.rows.filter((r) => (!flagged || r.flags.length) && matchesWords(query, r.name, r.email)),
  )
  const labels: Record<string, string> = {
    queued: 'Vorgemerkt',
    sending: 'Versand läuft',
    accepted: 'Vom Mailserver angenommen',
    failed: 'Abgelehnt',
    uncertain: 'Versand unklar',
    stale: 'Daten geändert',
  }
</script>

<h1>Spendenbescheinigungen</h1>
{#if data.summary}<p>
    {data.summary.total} Einträge · {data.summary.review} gesondert prüfen · {data.summary
      .crossYear} mit Rückzahlung über den Jahreswechsel
  </p>{/if}
<form class="workflow-actions" method="get">
  <label
    >Zahlungsjahr (Zürich) <input
      name="year"
      type="number"
      min="1900"
      max={data.current}
      value={data.year}
    /></label
  ><button>Jahr prüfen</button>
</form>
<p>
  Die Vorschau verschickt keine Nachrichten. Bitte prüfe Name, Adresse und Belege vor jeder
  Freigabe. Kläre Rückzahlungen über den Jahreswechsel separat.
</p>
{#if !data.allowed}<p>Nur Pascale kann den Versand freigeben.</p>{/if}
{#if data.pending}<p role="alert">
    Noch nicht berücksichtigt · {data.pending} Übernahmen mit früheren Beiträgen ohne verknüpften Account
    (alle Jahre).
  </p>{/if}
{#if form}<p role="status">
    {form.ok ? 'Für den Versand vorgemerkt.' : 'Freigabe nicht möglich. Prüfe die aktuellen Daten.'}
  </p>{/if}
<details>
  <summary>Alle Freigaben dieses Jahres ({data.history.length})</summary>
  {#each data.history as h (h.id)}<p>
      {h.name} · {h.recipient} · {money(data.locale, Number(h.amount))} · {labels[h.state]} · {h.id}
    </p>{/each}
</details>
{#if data.rows.length}
  <input
    type="search"
    placeholder="Name oder E-Mail suchen"
    aria-label="Bescheinigungen durchsuchen"
    bind:value={query}
  />
  <label><input type="checkbox" bind:checked={flagged} /> Nur Fälle mit Prüfhinweisen</label>
{/if}
{#each rows as row (row.evidence)}
  <details>
    <summary
      >{row.email ?? 'Ohne Adresse'} · {money(data.locale, row.total)}
      <small
        >{row.flags.length
          ? 'Bitte prüfen'
          : row.state
            ? labels[row.state]
            : row.items.length + ' Belege'}</small
      ></summary
    >
    {#each row.items as item (item.id)}<p>
        {item.paid} · {item.kind} · {money(data.locale, item.amount)} · {item.reference}
      </p>{/each}
    {#each row.flags as flag (flag)}<strong>{flag} </strong>{/each}
    {#if row.state}<p>{labels[row.state]}</p>
    {:else if data.allowed && data.year < data.current && !row.flags.length}
      <form method="post">
        <input type="hidden" name="evidence" value={row.evidence} />
        <label
          >Name für die Bescheinigung <input
            required
            maxlength="120"
            name="name"
            value={row.name}
          /></label
        >
        {#if row.guest}<label
            ><input required type="checkbox" name="identity" value="yes" /> Identität und Zuordnung der
            Gastbeiträge geprüft</label
          >{/if}
        {#if row.duplicate}<label
            ><input required type="checkbox" name="unique" value="yes" /> Doppelte Erfassung ausgeschlossen</label
          >{/if}
        {#if row.previous}<label
            ><input required type="checkbox" name="correction" value="yes" /> Korrektur von {row.previous}
            geprüft</label
          >{/if}
        <label
          ><input required type="checkbox" name="approve" value="yes" /> Empfänger und Betrag geprüft</label
        >
        <button>Freigeben und per E-Mail senden</button>
      </form>
    {/if}
  </details>
{:else}<p>
    {data.rows.length ? 'Keine passenden Einträge.' : 'Keine Beiträge für dieses Jahr.'}
  </p>{/each}

<style>
  summary {
    display: list-item;
    list-style-position: inside;
    cursor: pointer;
    font-weight: 750;
    min-height: 44px;
    align-content: center;
  }
  summary small {
    display: block;
    color: var(--kh-text-secondary);
  }
  details {
    margin-block: 8px;
    padding: 8px 12px;
    border: 1px solid var(--kh-border-divider);
    border-radius: 1rem;
    overflow-wrap: anywhere;
  }
  label {
    display: block;
    margin-block: 0.6rem;
  }
</style>
