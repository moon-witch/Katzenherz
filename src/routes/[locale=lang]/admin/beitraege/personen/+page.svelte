<script lang="ts">
  import AccountSearch from '../../uebernahme/AccountSearch.svelte'
  import { money, when } from '$lib/giving'
  import type { PageProps } from './$types'
  let { data }: PageProps = $props()
  let base = $derived(data.prefix + '/admin'),
    p = $derived(data.profile),
    path = $derived(base + '/uebernahme')
</script>

<section class="paper">
  <a class="back-link" href={base + '/beitraege'}>Beiträge</a>
  <h1>Spender finden</h1>
  {#key p?.person}<AccountSearch
      {path}
      invitations={false}
      profile={base + '/beitraege/personen'}
    />{/key}
  {#if p}
    <h2>{p.contact.name}</h2>
    <a href={'mailto:' + encodeURIComponent(p.contact.email).replace('%40', '@')}
      >{p.contact.email} · E-Mail schreiben</a
    >
    {#if p.contact.donor}
      {#if p.contact.delivery === 'accepted'}
        <p><a href={path + '?id=' + p.contact.donor + '&section=transfer'}>Spende erfassen →</a></p>
        <p>
          <a href={path + '?id=' + p.contact.donor + '&section=assign'}>Patenschaft hinzufügen →</a>
        </p>
      {/if}
      <p>
        <a href={path + '?id=' + p.contact.donor}
          >{p.contact.delivery === 'accepted'
            ? 'Verbunden · Überweisungen verwalten'
            : 'Einladung prüfen'} →</a
        >
      </p>
    {:else}
      <p><a href={path + '?person=' + p.person}>Patenschaft oder Spende erfassen →</a></p>
    {/if}
    {#each p.outstanding as row (row.id)}<p class="attention">
        <a href={base + '/beitraege/' + row.id}
          >{row.name} · {money('de', row.amount, row.currency)} ausstehend →</a
        >
      </p>{/each}
    <div class="columns">
      <div>
        <h3>Patenschaften</h3>
        {#each p.cats as cat (cat.id)}<p>
            <strong>{cat.name} · {cat.location}</strong> · {cat.active ? 'Aktiv' : 'Beendet'}
            {cat.startDay ?? ''}
            {!cat.active && cat.endDay ? '– ' + cat.endDay : ''}
            {#each cat.agreements as agreement (agreement.key)}<br /><small
                >{money('de', agreement.amount, agreement.currency)} pro Monat · {agreement.method}</small
              >{/each}
          </p>{:else}Noch keine Patenschaft{/each}
        <h3>Nachrichten</h3>
        <div class="records">
          {#each p.threads as thread (thread.id)}<p>
              <a href={base + '/posteingang/' + thread.id}
                >{thread.name ? thread.name + ' · ' + thread.location : 'Kontakt'} · {when(
                  'de',
                  thread.updated,
                )} · {thread.closed ? 'Abgeschlossen' : thread.answered ? 'Beantwortet' : 'Offen'} →</a
              >
            </p>{:else}Keine Nachrichten{/each}
        </div>
        <h3>Spendenbescheinigungen</h3>
        {#each p.archive as year (year.year)}<p id={'jahr-' + year.year}>
            {year.year} · {year.upload || year.id ? 'Verfügbar' : 'Noch nicht ausgestellt'}
          </p>{:else}Noch keine Bescheinigung{/each}
      </div>
      <div>
        {#if p.transfers.length}<h3>Überweisungen</h3>
          <div class="records">
            {#each p.transfers as t (t.id)}<p>
                {t.paid.split('-').reverse().join('.')} · {t.purpose} · {money('de', t.amount)}
              </p>{/each}
          </div>{/if}
        <h3>Spendenverlauf · online</h3>
        {#each p.history.amounts as total (total.currency)}<strong
            >{money('de', total.total, total.currency)}
          </strong>{/each}
        <div class="records">
          {#each p.history.payments as row (row.entry)}<p>
              {when('de', row.booked)} · {row.name ?? row.method}{row.location
                ? ' · ' + row.location
                : ''} · {money('de', row.amount, row.currency)}
            </p>{:else}Keine Online-Spenden{/each}
          {#if p.history.next}<a
              href={base + '/beitraege/personen?person=' + p.person + '&before=' + p.history.next}
              >Ältere Beiträge →</a
            >{/if}
        </div>
      </div>
    </div>
  {/if}
</section>

<style>
  [id^='jahr-'] {
    scroll-margin-block-start: 10rem;
  }
  [id^='jahr-']:target {
    background: var(--kh-palette-mist);
    padding: 0.8rem;
    border-radius: 1rem;
  }
  section {
    overflow-wrap: anywhere;
  }
  .columns {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
    gap: 1rem;
  }
  h2,
  h3 {
    margin: 1.2rem 0 0.4rem;
  }
  p {
    margin: 0.5rem 0;
  }
  .attention {
    background: var(--kh-palette-petal);
    padding: 0.8rem;
    border-radius: 1rem;
  }
  .records {
    max-height: 22rem;
    overflow: auto;
  }
</style>
