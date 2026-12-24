<script lang="ts">
  import { liveSearch } from '$lib/liveSearch'
  import { money, when } from '$lib/giving'
  import Trend from '$lib/Trend.svelte'
  import type { PageProps } from './$types'
  let { data, form }: PageProps = $props()
</script>

<div class="finance">
  <h1>Beiträge &amp; <em>Zahlungen</em></h1>
  <p>Lokale Simulation · Nur Redaktion</p>
  {#if !data.assistant}<Trend days={data.trend} locale={data.locale} />{/if}
  {#if data.stops.length}<h2>Offene Bestätigungen</h2>
    {#each data.stops as stop (stop.id)}
      <p>
        <a href={'/' + data.locale + '/admin/beitraege/' + stop.id}
          >{stop.stopKind === 'revoke' ? 'Widerruf' : 'Kündigung'} · {stop.method} · {stop.id.slice(
            -8,
          )} →</a
        >
        {stop.failed ? 'Prüfung erforderlich' : 'Ausstehend'} · Versuche {stop.attempts}
      </p>
    {/each}{/if}
  <section class="paper">
    <h2>Tagesabgleich</h2>
    <p>
      Letzter Lauf · {data.sync.last ? when(data.locale, data.sync.last) : 'Ausstehend'}<br
      />Nächste Prüfung · {when(data.locale, data.sync.next)} (Worker)
    </p>
    {#if data.sync.failed}<p role="alert">{data.sync.failed} Prüfungen fehlgeschlagen</p>{/if}
    {#if data.assistant}<form method="POST"><button>Jetzt abgleichen</button></form>{/if}
    {#if form?.checked}<p role="status">Abgleich abgeschlossen</p>{/if}
    {#each data.reports as day (day.day)}
      <h3>{day.day} {day.open ? '· Vorläufig' : ''}</h3>
      <p>
        Anbieter · {money(data.locale, Number(day.provider))}<br />Gebucht · {money(
          data.locale,
          Number(day.booked),
        )}<br />Stand · {when(data.locale, day.checked)}
      </p>
      {#each day.issues as issue (issue)}<p role="alert">
          <a href={'?q=' + encodeURIComponent(issue.reference)}>{issue.reference}</a> · {issue.reason}
          · {money(data.locale, issue.amount)}
        </p>{/each}
    {/each}
  </section>
  {#if data.gifts.length}<h2>Offene Geschenke</h2>
    {#each data.gifts as gift (gift.id)}<p>
        <a href={'/' + data.locale + '/admin/beitraege/' + gift.id}>{gift.id.slice(-8)} →</a> · {gift.delivery}
        · bis {gift.expires}
      </p>{/each}{/if}
  <form method="get" data-sveltekit-keepfocus data-sveltekit-noscroll>
    <label
      >Referenz suchen<input
        type="search"
        {@attach liveSearch()}
        name="q"
        value={data.query}
      /></label
    ><button>Suchen</button>
  </form>
  {#each data.unmatched as item (item)}<p role="alert">Nicht zugeordnet · {item.intent}</p>{/each}
  {#each data.items as item (item)}<p class="paper">
      <a href={'/' + data.locale + '/admin/beitraege/' + item.id}>{item.reference ?? item.id} →</a
      ><br />
      {item.method} · {money(data.locale, item.rappen)} · {item.status} · {item.result}
    </p>{/each}
</div>
