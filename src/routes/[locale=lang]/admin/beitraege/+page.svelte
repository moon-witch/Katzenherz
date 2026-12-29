<script lang="ts">
  import Icon from '$lib/Icon.svelte'
  import { page } from '$app/state'
  import FormSection from '$lib/components/common/FormSection.svelte'
  import { paymentLabel } from '$lib/kai/paymentLabel'
  import HistoryLinks from '$lib/components/account/HistoryLinks.svelte'
  import IdHint from '$lib/components/common/IdHint.svelte'
  import { liveSearch } from '$lib/navigation/liveSearch'
  import { money, when } from '$lib/giving'
  import Trend from '$lib/components/giving/Trend.svelte'
  import type { PageProps } from './$types'
  let { data, form }: PageProps = $props()
  let chosen = $derived(data.trend.at(-1)?.day ?? '')
</script>

{#snippet search()}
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
{/snippet}
{#snippet results()}
  {#each data.items as item (item.id)}<p class="paper">
      <a href={data.prefix + '/admin/beitraege/' + item.id}>Vorgang ansehen →</a><IdHint
        value={item.id}
        label="Vorgang"
      />{#if item.reference}<IdHint value={item.reference} label="Referenz" />{/if}<br />
      {item.method} · {money(data.locale, item.rappen, item.currency)} · {paymentLabel(
        item.status,
      )}{#if item.status !== item.result}
        · {paymentLabel(item.result)}{/if}
    </p>{:else}<p>
      {data.query ? 'Keine passende Zahlung. Prüfe die Referenz.' : 'Noch keine Zahlungen.'}
    </p>{/each}
  <HistoryLinks next={data.next} />
{/snippet}
<div class="finance">
  <h1>Beiträge &amp; <em>Zahlungen</em></h1>
  {#if data.assistant}{@render search()}{#if data.query}{@render results()}{/if}{/if}
  {#snippet links()}
    <a href={data.prefix + '/admin/beitraege/personen'}
      ><Icon name="search" size={18} /><span>Spender finden</span></a
    >
    <a href={data.prefix + '/admin/uebernahme'}
      ><Icon name="person" size={18} /><span>Bestehende Spender einladen</span></a
    >
    <a href={data.prefix + '/admin/uebernahme?verwaltung=1'}
      ><Icon name="mail" size={18} /><span>Einladungen verwalten</span></a
    >
    <a href={data.prefix + '/admin/beitraege/jahresabschluss'}
      ><Icon name="check" size={18} /><span>Jahresabschluss</span></a
    >
    <a href={data.prefix + '/admin/beitraege/bescheinigung'}
      ><Icon name="up" size={18} /><span>Spendenbescheinigung hochladen</span></a
    >
  {/snippet}
  <div class="overview">
    <h2>
      {data.unmatched.length ||
      data.diagnostics.differences ||
      data.sync.failed ||
      data.stops.some((s) => s.failed)
        ? 'Bitte prüfen'
        : 'Auf einen Blick'}
    </h2>
    {#if data.unmatched.length}<p>{data.unmatched.length} Zahlungen ohne Zuordnung</p>{/if}
    {#if data.diagnostics.differences}<p>
        {data.diagnostics.differences} Tage mit unterschiedlichen Beträgen · im Tagesabgleich prüfen
      </p>{/if}
    {#if data.sync.failed}<p>Der Abgleich ist unvollständig.</p>{/if}
    {#if data.stops.length}<a href="#stops"
        >{data.stops.length} Bestätigungen ausstehend · {data.stops.filter((s) => s.failed).length} zu
        prüfen →</a
      >{/if}
    <p>
      Heute gebucht · {money(data.locale, data.trend.at(-1)?.paid ?? 0)} · {data.gifts.length} offene
      Geschenke
    </p>
    <small>Lokale Simulation · Nur Redaktion</small>
  </div>
  {#if data.assistant}<details>
      <summary>Spender, Einladungen und Bescheinigungen</summary>
      <div class="finance-actions">{@render links()}</div>
    </details>{:else}<nav class="finance-actions" aria-label="Spender verwalten">
      {@render links()}
    </nav>{/if}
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
            <IdHint value={issue.reference} label="Referenz" /> · {paymentLabel(issue.reason)} · {money(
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
  {#if data.stops.length}<h2 id="stops">Offene Bestätigungen</h2>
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
  {#each data.unmatched as item (item)}<p role="alert">
      Nicht zugeordnet <IdHint value={item.intent} label="Referenz" />
    </p>{/each}
  {#if !data.assistant}{@render search()}{/if}
  {#if !data.assistant || !data.query}
    <FormSection title="Vorgänge" open={Boolean(data.query) || page.url.searchParams.has('before')}>
      {@render results()}
    </FormSection>
  {/if}
</div>

<style>
  .finance-actions {
    container-type: inline-size;
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    gap: 0.45rem;
    padding: 0.55rem;
    margin-block: 0.85rem;
    background: var(--kh-palette-mist);
    border-radius: 1.15rem;
  }
  .finance-actions a {
    grid-column: span 6;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.45rem;
    min-height: 44px;
    text-align: center;
    padding: 0.55rem;
    background: var(--kh-surface-photo);
    border-radius: 0.8rem;
    font-weight: 700;
    font-size: var(--kh-size-label);
    line-height: 1.3;
    text-decoration: none;
    hyphens: auto;
    overflow-wrap: anywhere;
    transition:
      background-color 180ms,
      color 180ms;
  }
  .finance-actions a:last-child {
    grid-column: 1/-1;
  }
  .finance-actions :global(svg) {
    flex: none;
  }
  @container (width < 24rem) {
    .finance-actions a {
      flex-direction: column;
      gap: 0.25rem;
    }
  }
  @container (width >= 44rem) {
    .finance-actions a {
      grid-column: span 2;
      flex-direction: column;
    }
    .finance-actions a:nth-child(2),
    .finance-actions a:last-child {
      grid-column: span 3;
    }
  }
  @media (hover: hover) {
    .finance-actions a:hover {
      background: var(--kh-palette-petal);
      color: var(--kh-action-hover);
    }
  }
  .overview {
    background: var(--kh-palette-mist);
    border-radius: 1rem;
    padding: 1rem;
    margin-block: 1rem;
  }
  .overview p {
    margin: 0.4rem 0;
  }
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
  @container (max-width: 430px) {
    dl {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 6px;
    }
    dl > div:last-child {
      grid-column: 1/-1;
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 8px;
      background: var(--kh-palette-mist);
      border-radius: 10px;
      padding: 5px;
    }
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
