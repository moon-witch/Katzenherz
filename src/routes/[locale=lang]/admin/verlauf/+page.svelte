<script lang="ts">
  import IdHint from '$lib/components/common/IdHint.svelte'
  import { revisionFields } from '$lib/editorial/revisionFields'
  import { states } from '$lib/account/noticeStates'
  import { tabStrip } from '$lib/navigation/tabMotion'
  import { activity, filters } from '$lib/editorial/activity'
  import { association } from '$lib/association'
  import Icon from '$lib/Icon.svelte'
  import { when } from '$lib/giving'
  const labels = {
    profile: 'Profil',
    story: 'Geschichte',
    campaign: 'Spendenaktion',
    update: 'Privates Update',
    answer: 'Private Antwort',
    memorial: 'Gedenkseite',
  }
  const icons = {
    profile: 'paw',
    story: 'image',
    campaign: 'heart',
    update: 'mail',
    answer: 'chat',
    memorial: 'care',
  } as const
  let { data, form } = $props()
  let base = $derived(data.prefix + '/admin/verlauf')
  let personal = $derived(base + '?view=activity')
  let offline = $state(typeof navigator !== 'undefined' && !navigator.onLine)
  let event = $derived(data.subject)
  let releases = $derived(
    data.items.map((item) => ({
      ...item,
      email: delivery(item.counts),
      heading: item.title + (item.number ? ' · Version ' + item.number : ''),
    })),
  )
  const zone = { timeZone: 'Europe/Zurich' }
  let dates = $derived(
    new Intl.DateTimeFormat(data.locale, {
      ...zone,
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }),
  )
  let times = $derived(new Intl.DateTimeFormat(data.locale, { ...zone, timeStyle: 'short' }))
  let exact = $derived(
    new Intl.DateTimeFormat(data.locale, { ...zone, dateStyle: 'long', timeStyle: 'medium' }),
  )
  function date(at: string) {
    return dates.format(new Date(at))
  }
  function delivery(counts: Record<string, number>) {
    return Object.entries(counts)
      .map(([state, count]) => count + ' × ' + (states[state] ?? state))
      .join(' · ')
  }
  const descriptions: Record<string, string> = {
    'editor-verified': 'Die Anmeldung für die Redaktion wurde mit einem Passkey bestätigt.',
    'profile-deleted':
      'Das Profil samt Entwürfen und Versionen wurde entfernt. Es kann nicht wiederhergestellt werden.',
    'settlement-review': 'Der Abgleich wurde angefordert. Die Berichte findest du unter Beiträge.',
    'instagram-connect': 'Der Lesezugriff für den Import wurde eingerichtet.',
    'instagram-capture': 'Der Beitrag wurde für die redaktionelle Prüfung erfasst.',
    'kai-handoff':
      'Der Fall wurde an den Zahlungsanbieter übergeben. Die Bestätigung steht zum Zeitpunkt der Übergabe noch aus.',
    'kai-settle': 'Ein passender Anbieterbeleg wurde geprüft und zugeordnet.',
    'kai-archive':
      'Dieser Entwurf wurde verworfen. Bestehende Veröffentlichungen bleiben erhalten.',
    suspend: 'Der Zugang zur Redaktion wurde gesperrt.',
    'key-added': 'Ein neuer Passkey wurde für deinen Redaktionszugang registriert.',
    'key-revoked': 'Dieser Passkey kann nicht mehr für die Anmeldung verwendet werden.',
    'enrol-authorised': 'Die Einrichtung eines Passkeys auf einem Gerät wurde freigegeben.',
    'revoke-sessions': 'Die aktiven Sitzungen deines Accounts wurden beendet.',
    'page-review': 'Die Fassung wurde vor der Veröffentlichung geprüft.',
    'question-closed': 'Die private Unterhaltung wurde geschlossen.',
    'private-stop':
      'Der Status wurde intern erfasst. Eine öffentliche Gedenkseite erfordert eine eigene Freigabe.',
  }
</script>

<svelte:window onoffline={() => (offline = true)} ononline={() => (offline = false)} />
<section class="ledger">
  <h1>Verlauf <em>der Redaktion</em></h1>
  <div
    class="views"
    data-tabs="pill"
    data-sveltekit-keepfocus
    {@attach tabStrip}
    role="group"
    aria-label="Ansicht"
  >
    <a href={base} aria-current={!data.mine ? 'page' : undefined}
      ><Icon name="image" size={18} />Freigaben</a
    >
    <a href={personal} aria-current={data.mine ? 'page' : undefined}
      ><Icon name="person" size={18} />Meine Aktivitäten</a
    >
  </div>
  {#if form?.problem}<p role="alert">{form.problem}</p>{/if}
  {#if offline}<p role="status">Offline · Entwürfe können erst online geöffnet werden.</p>{/if}
  {#if event}
    <div class="highlight" data-event={event.id}>
      <div class="heading">
        <span class="symbol"><Icon name={activity(event.action).icon} size={26} /></span>
        <h2>{activity(event.action).label}</h2>
        <IdHint value={event.id} label="Vorgang" />
      </div>
      <div>
        <dl class="facts">
          <div>
            <dt>Zeitpunkt · Zürich</dt>
            <dd><time>{exact.format(new Date(event.at))}</time></dd>
          </div>
          <div>
            <dt>Ausgeführt von</dt>
            <dd>{event.editor}</dd>
          </div>
          {#if !event.revision && event.title}<div>
              <dt>Eintrag</dt>
              <dd>{event.title}</dd>
            </div>{/if}
          {#if !event.revision && event.published}<div>
              <dt>Veröffentlicht am</dt>
              <dd>{exact.format(new Date(event.published))}</dd>
            </div>{/if}
          {#each event.details as detail, i (i)}<div class={{ full: detail.value.length > 80 }}>
              <dt>{detail.label}</dt>
              <dd class="eventDetail">{detail.value}</dd>
            </div>{/each}
        </dl>
        {#if descriptions[event.action]}<p>{descriptions[event.action]}</p>{/if}
        {#if event.section}<a class="inline" href={data.prefix + '/admin/seiten/' + event.section}
            >{association.de.nav[event.section]} ansehen <Icon name="arrow" size={17} /></a
          >{/if}
      </div>
    </div>
  {:else if !data.mine && !data.entity && !data.detail}
    <div class="filters" data-sveltekit-keepfocus role="group" aria-label="Freigaben filtern">
      <a href={base} aria-current={!data.kind ? 'true' : undefined}>Alle</a>
      {#each Object.entries(filters) as [key, label] (key)}
        <a href={base + '?kind=' + key} aria-current={data.kind === key ? 'true' : undefined}
          >{label}</a
        >
      {/each}
    </div>
  {:else if data.entity}
    <h2>Alle Versionen</h2>
  {/if}
  {#if data.mine && !data.subject}
    <p>Hier siehst du auch gespeicherte Entwürfe, Vorschauen und Abfragen von Kai.</p>
    {#each data.activities as item, i (item.id)}
      {#if i === 0 || date(item.at) !== date(data.activities[i - 1].at)}<h2 class="day">
          {date(item.at)}
        </h2>{/if}
      <a href={base + '?event=' + item.id} class="row activity" data-event={item.id}>
        <time>{times.format(new Date(item.at))}</time>
        <span class="symbol"><Icon name={activity(item.action).icon} /></span>
        <span class="content"
          ><strong>{activity(item.action).label}</strong>
          {#if item.section}<small>{association.de.nav[item.section]}</small
            >{:else if item.title}<small>{item.title}</small>{/if}
        </span>
        <span class="more"><Icon name="arrow" /></span>
      </a>
    {:else}<p class="empty">Noch keine Aktivitäten.</p>{/each}
  {:else if !data.mine || data.items.length}
    {#each releases as item, i (item.revision)}
      {#if !data.detail && (i === 0 || date(item.published) !== date(data.items[i - 1].published))}<h2
          class="day"
        >
          {date(item.published)}
        </h2>{/if}
      <div class={['record', { detail: data.detail }]} data-revision={item.revision}>
        {#if !data.detail}
          <a class="row" href={base + '?revision=' + item.revision}>
            <time>{times.format(new Date(item.published))}</time>
            <span class="symbol"><Icon name={icons[item.kind]} /></span>
            <span class="content"
              ><small>{labels[item.kind]} · {item.actor}</small>
              <strong>{item.heading}</strong>
              {#if item.email}<small class="mail"><Icon name="mail" size={15} />{item.email}</small
                >{/if}
            </span>
            <span class={['badge', { private: item.kind === 'answer' || item.kind === 'update' }]}
              >{item.audience}</span
            >
            <span class="more">Ansehen →</span>
          </a>
        {:else}
          <div class="heading">
            <span class="symbol"><Icon name={icons[item.kind]} /></span>
            <div>
              <small>{labels[item.kind]} · {item.audience}</small>
              <h2>{item.heading}</h2>
            </div>
          </div>
          <dl class="facts">
            <div>
              <dt>Veröffentlicht am</dt>
              <dd>{when(data.locale, item.published)}</dd>
            </div>
            <div>
              <dt>Redaktion</dt>
              <dd>{item.actor}</dd>
            </div>
          </dl>
          {#if item.body}<h3>
              {item.kind === 'campaign'
                ? 'Spendenzweck'
                : item.kind === 'answer'
                  ? 'Antwort'
                  : 'Inhalt'}
            </h3>
            <p class="copy">{item.body}</p>{/if}
          {#if item.alt}<p class="alt"><b>Alternativtext</b><br />{item.alt}</p>{/if}
          {#if data.changes}<p class="changes">
              <b>Änderungen</b> · {data.changes.map((k) => revisionFields[k] ?? k).join(', ') ||
                'Inhalt unverändert'}
            </p>{/if}
          {#if item.kind === 'answer'}<a
              class="inline"
              href={data.prefix + '/admin/posteingang/' + item.entity}>Zum privaten Gespräch →</a
            >{/if}
          {#if item.deliveries.length}
            <section class="delivery">
              <h3>Versandverlauf</h3>
              <p>{item.email}</p>
              {#each item.deliveries as mail (mail.id)}
                <strong
                  >E-Mail <IdHint value={mail.id} label="E-Mail" /> · {states[mail.state]}</strong
                >
                <ol>
                  {#each mail.events as event, index (index)}<li>
                      {event.at ? when(data.locale, event.at) : 'Zeitpunkt unbekannt'} · {states[
                        event.state
                      ]}
                    </li>{/each}
                </ol>
              {/each}
              <small
                >Die Übergabe an den Mailserver bestätigt keinen Empfang. Bereits versandte E-Mails
                können nicht zurückgerufen werden.</small
              >
            </section>
          {/if}
          <div class="links">
            {#if item.previous && !data.changes}<p>
                Vorherige Version <IdHint value={item.previous} label="Vorherige Version" /> · Kein archivierter
                Inhalt
              </p>
            {:else if item.previous}<a class="inline" href={base + '?revision=' + item.previous}
                >Vorherige Version →</a
              ><IdHint value={item.previous} label="Vorherige Version" />{/if}
            {#if item.source}<a class="inline" href={base + '?revision=' + item.source}
                >Wiederhergestellt aus →</a
              ><IdHint value={item.source} label="Wiederhergestellt aus" />{/if}
            {#if item.number}<a class="inline" href={base + '?entity=' + item.entity}
                >Alle Versionen →</a
              >{/if}
          </div>
          <small
            >{labels[item.kind]}
            <IdHint value={item.revision} label="Version" /> · Freigabe <IdHint
              value={item.approval}
              label="Freigabe"
            /></small
          >
          {#if item.blocked}<p>Nur zur Ansicht</p>
          {:else if item.busy}<p>Ein Entwurf ist bereits in Bearbeitung.</p>
          {:else if item.base !== item.revision}<p>
              Die aktuelle Fassung bleibt unverändert. Eine neue Freigabe ist erforderlich.
              {#if item.kind === 'campaign'}Ziel und Enddatum bleiben auf dem aktuellen Stand.{/if}
            </p>{/if}
        {/if}
        {#if data.assistant && !item.blocked && !item.busy && item.revision !== item.base}
          <form method="POST" action="?/restore">
            <input type="hidden" name="kind" value={item.kind} />
            <input type="hidden" name="entity" value={item.entity} />
            <input type="hidden" name="base" value={item.base} />
            <input type="hidden" name="revision" value={item.revision} />
            <button disabled={offline}>Als Entwurf öffnen →</button>
          </form>
        {/if}
      </div>
    {:else}<p class="empty">
        {data.kind ? 'Keine Freigaben in dieser Kategorie.' : 'Noch keine Freigaben vorhanden.'}
      </p>{/each}
  {/if}
  <div class="foot">
    {#if data.entity || data.detail || data.before}<a
        class="back-link inline"
        href={data.mine ? personal : base}>{data.mine ? 'Alle Aktivitäten' : 'Gesamter Verlauf'}</a
      >{/if}
    {#if data.more}<a
        class="inline"
        href={data.mine
          ? personal + '&before=' + data.activities.at(-1)?.id
          : base +
            '?before=' +
            data.items.at(-1)?.revision +
            (data.entity ? '&entity=' + data.entity : '') +
            (data.kind ? '&kind=' + data.kind : '')}>Ältere Einträge →</a
      >{/if}
  </div>
</section>

<style>
  .facts {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 290px), 1fr));
    gap: 10px 24px;
    margin: 16px 0;
  }
  .facts div {
    min-width: 0;
    padding: 10px 0;
    border-top: 1px solid var(--kh-border-divider);
  }
  .facts dt {
    font-size: var(--kh-size-small);
    font-weight: 800;
    color: var(--kh-palette-fern);
  }
  .facts dd {
    margin: 3px 0 0;
    line-height: 1.55;
  }
  .facts .full {
    grid-column: 1/-1;
  }
  .detail h3 {
    margin-bottom: 4px;
  }
  .eventDetail {
    white-space: pre-line;
    overflow-wrap: anywhere;
  }
  .ledger {
    container-type: inline-size;
    max-width: 980px;
    overflow-wrap: anywhere;
  }
  .ledger a {
    font-weight: 800;
    text-decoration: none;
  }
  .views,
  .filters,
  .inline,
  .links,
  .foot,
  .heading,
  .mail {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .views,
  .filters,
  .links,
  .foot {
    flex-wrap: wrap;
  }
  .views {
    background: var(--kh-palette-mist);
    border-radius: 18px;
    padding: 5px;
    width: fit-content;
    gap: 3px;
    margin: 18px 0;
  }
  .views a,
  .filters a {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    min-height: 44px;
    padding: 6px 16px;
    color: inherit;
    border-radius: 14px;
  }
  .views a[aria-current] {
    background: white;
    box-shadow: 0 2px 6px #20362415;
  }
  .filters {
    gap: 4px;
  }
  .filters a {
    font-size: var(--kh-size-label);
    padding-inline: 13px;
    border-radius: 30px;
  }
  .filters a[aria-current] {
    background: var(--kh-palette-pine);
    color: white;
  }
  .filters a:not([aria-current]):hover,
  .views a:hover {
    background: var(--kh-palette-postcard);
  }
  .day {
    font: 800 var(--kh-size-body)/1.35 var(--kh-family-body);
    letter-spacing: normal;
    margin: 28px 0 12px;
    display: flex;
    align-items: center;
    gap: 14px;
  }
  .day:after {
    content: '';
    flex: 1;
    background: var(--kh-border-divider);
    height: 1px;
  }
  .record,
  .activity,
  .empty {
    background: white;
    border: 1px solid var(--kh-sheet-border);
    border-radius: 20px;
    margin-bottom: 10px;
    box-shadow: 0 3px 8px #3e351407;
  }
  .row {
    display: grid;
    grid-template-columns: 48px 46px minmax(0, 1fr) auto auto;
    gap: 16px;
    align-items: center;
    padding: 18px 20px;
    color: inherit;
    border-radius: 20px;
    transition: background 0.16s;
  }
  .activity {
    grid-template-columns: 48px 46px minmax(0, 1fr) auto;
  }
  .row:hover,
  .row:focus-visible {
    background: var(--kh-palette-postcard);
  }
  time,
  small,
  .badge {
    font-size: var(--kh-size-small);
    line-height: 1.45;
    font-weight: 650;
  }
  time {
    font-variant-numeric: tabular-nums;
  }
  .symbol {
    width: 46px;
    height: 46px;
    display: grid;
    place-items: center;
    flex: none;
    border-radius: 50%;
    background: var(--kh-palette-mist);
    color: var(--kh-palette-pine);
  }
  .content {
    display: grid;
    gap: 3px;
  }
  .content strong {
    font-size: var(--kh-size-lead);
    line-height: 1.35;
  }
  .mail {
    gap: 6px;
  }
  .badge {
    font-size: var(--kh-size-small);
    font-weight: 800;
    padding: 5px 11px;
    background: var(--kh-palette-mist);
    border-radius: 25px;
    justify-self: start;
  }
  .private {
    background: var(--kh-palette-postcard);
  }
  .more,
  .inline {
    color: var(--kh-palette-rose);
    font-size: var(--kh-size-label);
  }
  .more {
    display: flex;
    align-items: center;
  }
  .inline {
    min-height: 44px;
  }
  .inline:hover {
    text-decoration: underline;
  }
  .highlight,
  .detail,
  .empty {
    padding: clamp(16px, 4cqi, 34px);
  }
  .highlight {
    background: var(--kh-palette-mist);
    border-radius: 22px;
    gap: 18px;
    align-items: flex-start;
    margin-bottom: 14px;
  }
  .highlight .symbol {
    background: white;
  }
  .heading {
    gap: 16px;
  }
  .heading h2,
  .highlight h2 {
    font-size: var(--kh-size-preview-section);
    margin: 4px 0;
  }
  .copy {
    white-space: pre-wrap;
    line-height: 1.65;
    max-width: 70ch;
    margin: 4px 0 16px;
  }
  .alt {
    font-size: var(--kh-size-label);
  }
  .changes,
  .delivery {
    background: var(--kh-palette-paper);
    border-radius: 16px;
    padding: 16px 18px;
    margin-block: 18px;
  }
  .delivery h3 {
    margin: 0;
  }
  .delivery ol {
    border-left: 2px solid var(--kh-palette-sage);
    margin: 10px 0 18px 6px;
    padding-left: 17px;
    list-style: none;
  }
  .delivery li {
    padding: 5px 0;
    font-size: var(--kh-size-label);
  }
  .links {
    border-top: 1px solid var(--kh-border-divider);
    margin-top: 16px;
    column-gap: 24px;
  }
  .foot {
    justify-content: space-between;
    margin-top: 14px;
  }
  .record form {
    padding: 0 16px 14px;
  }
  .detail form {
    padding: 0;
  }
  @container (max-width:740px) {
    .row {
      grid-template-columns: 38px minmax(0, 1fr) auto;
      grid-template-areas: 'icon content time' 'icon badge more';
      gap: 9px 10px;
      padding: 14px;
    }
    .activity {
      grid-template-areas: 'icon content time' 'icon content more';
    }
    .row .symbol {
      grid-area: icon;
      width: 38px;
      height: 38px;
      align-self: start;
    }
    .content {
      grid-area: content;
    }
    .content strong {
      font-size: var(--kh-size-body);
    }
    .row time {
      grid-area: time;
      justify-self: end;
    }
    .more {
      grid-area: more;
      justify-self: end;
      font-size: var(--kh-size-small);
    }
    .badge {
      grid-area: badge;
    }
  }
  @container (max-width:470px) {
    .views {
      width: 100%;
      font-size: var(--kh-size-small);
    }
    .views a {
      padding: 4px 6px;
      flex: auto;
    }
    .filters a {
      padding: 4px 9px;
      font-size: var(--kh-size-small);
    }
    .heading,
    .highlight {
      gap: 10px;
      align-items: flex-start;
    }
    .heading .symbol,
    .highlight .symbol {
      width: 35px;
      height: 35px;
    }
    .row:not(.activity) {
      grid-template-areas: 'icon content content' 'time badge more';
    }
    .row:not(.activity) time {
      justify-self: center;
    }
    .row small {
      font-size: var(--kh-size-small);
    }
  }
</style>
