<script lang="ts">
  import { revisionFields } from '$lib/revisionFields'
  import { states } from '$lib/noticeStates'
  const labels = {
    profile: 'Profil',
    story: 'Geschichte',
    campaign: 'Spendenaktion',
    update: 'Privates Update',
    answer: 'Private Antwort',
    memorial: 'Gedenkseite',
  }
  import { when } from '$lib/giving'
  let { data, form } = $props()
  let base = $derived('/' + data.locale + '/admin/verlauf')
  let offline = $state(typeof navigator !== 'undefined' && !navigator.onLine)
</script>

<svelte:window onoffline={() => (offline = true)} ononline={() => (offline = false)} />
<h1>Verlauf der <em>Redaktion</em></h1>
<p>Freigaben, Änderungen und Benachrichtigungen</p>
{#if data.entity || data.detail || data.before}<a href={base}>← Gesamter Verlauf</a>{/if}
{#if form?.problem}<p role="alert">{form.problem}</p>{/if}
{#if offline}<p role="status">Offline · Entwürfe können erst online geöffnet werden.</p>{/if}
<div class="paper">
  {#each data.items as item (item.revision)}
    <div class="record" data-revision={item.revision}>
      <div class="row">
        <div>
          <strong
            >{#if item.kind === 'story' || item.kind === 'campaign'}{labels[item.kind]} ·
            {/if}{item.title} · {item.number ? 'Version ' + item.number : labels[item.kind]}</strong
          >
          <p>
            {when(data.locale, item.published)} · {item.actor} · {item.audience} · {Object.entries(
              item.counts,
            )
              .map(([state, count]) => count + ' × ' + states[state])
              .join(' · ') || 'Keine E-Mails'}
          </p>
        </div>
        {#if !data.detail}<a href={base + '?revision=' + item.revision}>Ansehen →</a>{/if}
      </div>
      {#if data.detail}
        <p>{labels[item.kind]} · {item.revision.slice(-8)} · Freigabe {item.approval.slice(-8)}</p>
        {#if item.body}<p>{item.body}</p>{/if}
        {#if item.kind === 'answer'}<a
            href={'/' + data.locale + '/admin/posteingang/' + item.entity}
            >Zum privaten Gespräch →</a
          >{/if}
        {#if item.deliveries.length}
          <h2>Versandverlauf</h2>
          <p>
            Die Übergabe an den Mailserver bestätigt keinen Empfang. Bereits versandte E-Mails
            können nicht zurückgerufen werden.
          </p>
          {#each item.deliveries as mail (mail.id)}
            <strong>E-Mail · {mail.id.slice(-8)} · {states[mail.state]}</strong>
            <ol>
              {#each mail.events as event (event.state)}
                <li>
                  {event.at ? when(data.locale, event.at) : 'Zeitpunkt unbekannt'} · {states[
                    event.state
                  ]}
                </li>
              {/each}
            </ol>
          {/each}
        {/if}
        {#if item.alt}<p>Alternativtext · {item.alt}</p>{/if}
        {#if data.changes}<p>
            Änderungen · {data.changes.map((k) => revisionFields[k] ?? k).join(', ') ||
              'Inhalt unverändert'}
          </p>{/if}
        {#if item.previous && !data.changes}<p>
            Vorherige Version · {item.previous.slice(-8)} · Kein archivierter Inhalt
          </p>
        {:else if item.previous}<a href={base + '?revision=' + item.previous}
            >Vorherige Version · {item.previous.slice(-8)} →</a
          >{/if}
        {#if item.source}<a href={base + '?revision=' + item.source}
            >Wiederhergestellt aus · {item.source.slice(-8)} →</a
          >{/if}
        {#if item.number}<a href={base + '?entity=' + item.entity}>Alle Versionen →</a>{/if}
        {#if item.blocked}<p>Nur zur Ansicht</p>
        {:else if item.busy}<p>Ein Entwurf ist bereits in Bearbeitung.</p>
        {:else if item.base !== item.revision}<p>
            Die aktuelle Fassung bleibt unverändert. Eine neue Freigabe ist erforderlich.
            {#if item.kind === 'campaign'}Ziel und Enddatum bleiben auf dem aktuellen Stand.{/if}
          </p>{/if}
      {/if}
      {#if !item.blocked && !item.busy && item.revision !== item.base}
        {#if data.assistant}<form method="POST" action="?/restore">
            <input type="hidden" name="kind" value={item.kind} />
            <input type="hidden" name="entity" value={item.entity} />
            <input type="hidden" name="base" value={item.base} />
            <input type="hidden" name="revision" value={item.revision} />
            <button disabled={offline}>Als Entwurf öffnen →</button>
          </form>{/if}
      {/if}
    </div>
  {:else}<p>Noch keine Freigaben vorhanden.</p>{/each}
</div>
{#if data.more}<a
    href={base +
      '?before=' +
      data.items[data.items.length - 1].revision +
      (data.entity ? '&entity=' + data.entity : '')}>Ältere Einträge →</a
  >{/if}
<a href={'/' + data.locale + '/admin'}>← Redaktion</a>

<style>
  .paper {
    max-width: 870px;
    margin: 1.75rem 0;
  }
  .record {
    padding: 1rem 0;
    border-bottom: 1px solid var(--kh-palette-cream);
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 0.5rem;
  }
  .row div {
    flex: 1 1 165px;
    min-width: 0;
  }
  .row p {
    margin: 0;
    font-size: 0.95rem;
  }
  a,
  button {
    color: var(--kh-palette-rose);
    display: block;
    font-weight: 800;
  }
  button {
    background: none;
    width: auto;
    margin-left: auto;
    padding: 8px 0;
  }
</style>
