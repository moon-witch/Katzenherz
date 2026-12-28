<script lang="ts">
  import HistoryLinks from '$lib/components/account/HistoryLinks.svelte'
  import IdHint from '$lib/components/common/IdHint.svelte'
  import { liveSearch } from '$lib/navigation/liveSearch'
  import { money, when } from '$lib/giving'
  import Trend from '$lib/components/giving/Trend.svelte'
  import type { PageProps } from './$types'
  let { data, form }: PageProps = $props()
  let chosen = $derived(data.trend.at(-1)?.day ?? '')
</script>

<div class="finance">
  <h1>Beiträge &amp; <em>Zahlungen</em></h1>
  <a href={data.prefix + '/admin/uebernahme'}>Bestehende Spender einladen →</a>
  <a href={data.prefix + '/admin/uebernahme?verwaltung=1'}>Einladungen verwalten →</a>
  <a href={data.prefix + '/admin/beitraege/jahresabschluss'}>Jahresabschluss →</a>
  <a href={data.prefix + '/admin/beitraege/bescheinigung'}>Spendenbescheinigung hochladen →</a>
  <p>Lokale Simulation · Nur Redaktion</p>
  <details>
    <summary>Stand des Zahlungsabgleichs</summary>
    <p>
      {data.diagnostics.pending} unverarbeitete Ereignisse {#if data.diagnostics.oldest}· ältester
        Eingang am {when(data.locale, data.diagnostics.oldest)}{/if}
    </p>
    <p>
      {data.diagnostics.dirty} Tage neu zu prüfen · {data.diagnostics.differences} Tage mit Betragsabweichung
    </p>
    <p>
      Letzter vollständiger Abgleich · {data.diagnostics.verified
        ? when(data.locale, data.diagnostics.verified)
        : 'ausstehend'}
    </p>
  </details>
  {#snippet daily(day: string, choose: (date: string) => void)}
    <section class="reconciliation" aria-label="Tagesabgleich">
      <h3>Tagesabgleich</h3>
      {#each data.reports.filter((r) => r.day === day) as report (report.day)}
        <small>{report.open ? 'Vorläufig · ' : ''}Stand {when(data.locale, report.checked)}</small>
        <dl>
          {#each [['Anbieter', Number(report.provider)], ['Gebucht beim Abgleich', Number(report.booked)], ['Differenz', Number(report.provider) - Number(report.booked)]] as metric (metric[0])}
            <div>
              <dt>{metric[0]}</dt>
              <dd>{money(data.locale, Number(metric[1]))}</dd>
            </div>
          {/each}
        </dl>
        {#if report.eurProvider !== '0' || report.eurBooked !== '0'}<p>
            Anbieter · {money(data.locale, Number(report.eurProvider), 'EUR')} · Gebucht · {money(
              data.locale,
              Number(report.eurBooked),
              'EUR',
            )}
          </p>{/if}
        {#each report.issues as issue, i (i)}
          <p role="alert">
            <a href={'?q=' + encodeURIComponent(issue.reference)}>Fall prüfen</a>
            <IdHint value={issue.reference} label="Referenz" /> · {issue.reason} · {money(
              data.locale,
              issue.amount,
              issue.currency,
            )}
          </p>
        {:else}{#if report.booked === report.provider && report.eurBooked === report.eurProvider}<small
              >Keine Abweichungen</small
            >{/if}{/each}
      {:else}<p>Für diesen Tag liegt noch kein Abgleich vor.</p>{/each}
      {#if data.reports.some((r) => r.issues.length)}
        <label
          >Tage mit Klärungsbedarf
          <select
            value={day}
            onchange={(e) => {
              if (e.currentTarget.value) choose(e.currentTarget.value)
            }}
          >
            <option value="">Tag wählen</option>
            {#each data.reports.filter((r) => r.issues.length) as r (r.day)}
              <option value={r.day}
                >{r.day.split('-').reverse().join('.')} · {r.issues.length} offen</option
              >
            {/each}
          </select></label
        >
      {/if}
    </section>
  {/snippet}
  {#if !data.assistant}<Trend
      days={data.trend}
      locale={data.locale}
      {daily}
      earliest={data.reports.at(-1)?.day}
    />
  {:else}
    <label
      >Tag auswählen<input type="date" bind:value={chosen} max={data.trend.at(-1)?.day} /></label
    >
    {@render daily(chosen, (v) => (chosen = v))}
  {/if}
  <div class="sync">
    <small
      >Letzter Lauf · {data.sync.last ? when(data.locale, data.sync.last) : 'Ausstehend'}<br
      />Nächste Prüfung · {when(data.locale, data.sync.next)}</small
    >
    {#if data.sync.failed}<p role="alert">{data.sync.failed} Prüfungen fehlgeschlagen</p>{/if}
    {#if data.assistant}<form method="POST"><button>Jetzt abgleichen</button></form>{/if}
    {#if form?.checked}<p role="status">Abgleich abgeschlossen</p>{/if}
  </div>
  {#if data.stops.length}<h2>Offene Bestätigungen</h2>
    {#each data.stops as stop (stop.id)}
      <p>
        <a href={data.prefix + '/admin/beitraege/' + stop.id}
          >{stop.stopKind === 'revoke' ? 'Widerruf' : 'Kündigung'} · {stop.method} →</a
        ><IdHint value={stop.id} label="Vorgang" />
        {stop.failed ? 'Prüfung erforderlich' : 'Ausstehend'} · Versuche {stop.attempts}
      </p>
    {/each}{/if}
  {#if data.gifts.length}<h2>Offene Geschenke</h2>
    {#each data.gifts as gift (gift.id)}<p>
        <a href={data.prefix + '/admin/beitraege/' + gift.id}>Geschenk ansehen →</a><IdHint
          value={gift.id}
          label="Geschenk"
        /> · {gift.delivery}
        · bis {gift.expires}
      </p>{/each}{/if}
  <form class="workflow-actions" method="get" data-sveltekit-keepfocus data-sveltekit-noscroll>
    <label
      >Referenz suchen<input
        type="search"
        {@attach liveSearch()}
        name="q"
        value={data.query}
      /></label
    ><button>Suchen</button>
  </form>
  {#each data.unmatched as item (item)}<p role="alert">
      Nicht zugeordnet <IdHint value={item.intent} label="Referenz" />
    </p>{/each}
  {#each data.items as item (item.id)}<p class="paper">
      <a href={data.prefix + '/admin/beitraege/' + item.id}>Vorgang ansehen →</a><IdHint
        value={item.id}
        label="Vorgang"
      />{#if item.reference}<IdHint value={item.reference} label="Referenz" />{/if}<br />
      {item.method} · {money(data.locale, item.rappen, item.currency)} · {item.status} · {item.result}
    </p>{/each}
  <HistoryLinks next={data.next} />
</div>

<style>
  .reconciliation {
    border-top: 1px solid var(--kh-border-divider);
    margin-top: 16px;
    padding-top: 12px;
    text-align: center;
  }
  .reconciliation h3,
  .reconciliation p,
  dd {
    margin: 0;
  }
  dl {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(126px, 100%), 1fr));
    gap: 10px;
    margin: 12px 0;
  }
  dt,
  small {
    font-size: var(--kh-size-small);
  }
  dd {
    font-weight: 800;
    overflow-wrap: anywhere;
  }
  .reconciliation label {
    display: grid;
    justify-content: center;
    text-align: left;
    margin-top: 8px;
    font-size: var(--kh-size-small);
  }
  .sync {
    margin-bottom: 20px;
  }
</style>
