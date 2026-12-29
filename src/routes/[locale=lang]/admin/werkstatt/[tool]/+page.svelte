<script lang="ts">
  import { when as reminderTime } from '$lib/giving'
  import IdHint from '$lib/components/common/IdHint.svelte'
  import { liveSearch } from '$lib/navigation/liveSearch'
  import Routine from './Routine.svelte'
  import { getContext } from 'svelte'
  import { languages } from '$lib/association'
  import { locales } from '$lib/i18n'
  import { alternatives, mediaURL, placeholderIcon } from '$lib/profile'
  import { kinds, tools, editPath, resumePath } from '$lib/kai/kaiWork'
  import ConfirmButton from '$lib/components/common/ConfirmButton.svelte'
  import StoryChanges from '$lib/components/editorial/StoryChanges.svelte'
  import type { PageProps } from './$types'
  let { data, form }: PageProps = $props()
  const portraits = $derived(
    new Map(
      data.roster.map((cat) => [
        cat.id,
        cat.photo ? mediaURL(cat.photo, false, 480) : placeholderIcon,
      ]),
    ),
  )
  import { matchesWords } from '$lib/kai/capabilities'
  let plannerQuery = $derived(data.tool === 'wochenplan' ? data.q : '')
  const waitingCats = $derived(
    data.plan
      .filter((cat) => matchesWords(plannerQuery, cat.title))
      .map((cat) => ({
        ...cat,
        details: data.plannerDetails.find((item) => item.animal === cat.id),
      })),
  )
  let limit = $state(3)
  $effect(() => {
    void data.q
    limit = 3
  })
  type Row = PageProps['data']['translations'][number]
  const review =
    getContext<(path: string, version: string, patch: Record<string, string>) => void>(
      'reviewTranslation',
    )
  let search = $state(''),
    filter = $state(''),
    visible = $state(8)
  let results = $derived(
    data.translations.filter(
      (row) =>
        (!filter || row.gaps.some((g) => g.lang === filter)) && matchesWords(search, row.title),
    ),
  )
  let requests = $state<
    Record<string, { loading?: boolean; error?: string; patch?: Record<string, string> }>
  >({})
  async function generate(row: Row) {
    const queue = row.version
    if (requests[queue]?.loading) return
    requests[queue] = { loading: true }
    try {
      const response = await fetch('/api/admin/translations', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ queue }),
        redirect: 'error',
      })
      if (!response.ok) {
        requests[queue] = {
          error:
            response.status === 409
              ? 'Die Version wurde geändert. Bitte lade die Liste neu.'
              : response.status === 400
                ? 'Bitte prüfe das Original auf Links oder sensible Angaben.'
                : response.status === 429
                  ? 'Zu viele Anfragen. Bitte versuche es später erneut.'
                  : 'Übersetzung nicht verfügbar. Bitte erneut versuchen.',
        }
        return
      }
      requests[queue] = { patch: await response.json() }
    } catch {
      requests[queue] = { error: 'Bitte prüfe deine Verbindung.' }
    }
  }
  const resume = getContext<(id: string) => void>('resumeKai')
  let base = $derived(data.prefix + '/admin')
  let path = $derived(base + '/werkstatt/' + data.tool)
  const date = (s: string) =>
    new Date(s).toLocaleString('de-CH', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Europe/Zurich',
    })
  import { states } from '$lib/account/noticeStates'
  const delivery: Record<string, string> = { ...states, sent: 'Gesendet' }
  import { paymentLabel } from '$lib/kai/paymentLabel'
</script>

<section class="work" aria-label="Aufgabe in Kai">
  {#if !data.assistant || data.tool !== 'wochenplan'}<h2>{tools[data.tool]}</h2>{/if}
  {#if !data.assistant}
    <a class="action" href={path + '?assistant=1'}>Mit Kai öffnen</a>
  {:else}
    {#if form?.problem}<p role="alert">{form.problem}</p>{/if}
    {#if data.entity && data.releases[0]?.animal}<a
        href={base + '/entwuerfe?animal=' + data.releases[0].animal}>Zurück zur privaten Timeline</a
      >{:else if data.entity}<a href={path}>Zur Auswahl</a>{/if}
    {#if data.routine}<Routine
        info={data.routine}
        {path}
        locale={data.locale}
        entity={data.entity}
      />{/if}
    {#if data.tool === 'suche' || data.tool === 'entwuerfe' || (data.tool === 'ruecknahme' && !data.entity)}
      {#if data.entity}<p>
          Nur der ausgewählte Entwurf wird verworfen. Die veröffentlichte Fassung bleibt bestehen.
        </p>{:else}<form method="GET">
          {#if data.tool === 'entwuerfe'}
            <label
              >Gespeicherte Entwürfe<select
                onchange={(e) => e.currentTarget.form?.requestSubmit()}
                name="kind"
                ><option value="">Alle Arten</option
                >{#each Object.entries(kinds) as [key, title] (key)}<option
                    value={key}
                    selected={data.kind === key}>{title}</option
                  >{/each}</select
              ></label
            >
          {:else}
            <label
              >{data.tool === 'suche' ? 'Titel' : 'Titel oder Katze'}<input
                type="search"
                {@attach liveSearch()}
                name="q"
                maxlength="80"
                value={data.q}
              /></label
            >
          {/if}
          {#if data.tool !== 'entwuerfe'}<button class="chip">Suchen</button>{/if}
        </form>{/if}
    {/if}
    {#if data.tool === 'suche' || data.tool === 'entwuerfe'}
      {#if data.tool === 'suche'}<small role="status"
          >{data.work.length === 1 ? '1 Eintrag' : data.work.length + ' Einträge'}</small
        >{/if}
      {#each data.work.slice(0, limit) as r (r.version)}
        <article>
          <small
            >{kinds[r.kind]} · {r.kind !== 'page' && r.status
              ? r.status === 'closed'
                ? 'Geschlossen'
                : r.status === 'withdrawn'
                  ? 'Zurückgezogen'
                  : 'Neue Nachricht'
              : r.published
                ? 'Veröffentlicht'
                : r.approval
                  ? 'Geprüft'
                  : 'Entwurf'} · {date(r.changed)}</small
          >
          <strong>{r.title} <IdHint value={r.version} label="Version" /></strong>
          {#if data.tool === 'suche'}
            <a href={base + editPath(r)}>{r.status === 'closed' ? 'Ansehen' : 'Bearbeiten'}</a>
          {:else}
            <div class="draftActions">
              <a href={base + resumePath(r)}
                >{r.kind === 'reply'
                  ? 'Antwort prüfen'
                  : r.approval
                    ? 'Zur Vorschau'
                    : 'Zur Prüfung'}</a
              >
              <a href={base + editPath(r)}>Bearbeiten</a>
              <form method="POST" action="?/archive">
                <input type="hidden" name="version" value={r.version} />
                <ConfirmButton
                  label="Verwerfen"
                  question={'Entwurf „' +
                    r.title +
                    '“ verwerfen? Veröffentlichungen bleiben erhalten.'}
                  value="archive"
                />
              </form>
            </div>
          {/if}
        </article>
      {:else}<p>Keine passenden Einträge.</p>{/each}
      {#if data.work.length > limit}<button type="button" class="chip" onclick={() => (limit += 3)}
          >Mehr anzeigen ({data.work.length - limit})</button
        >{/if}
      {#if data.tool === 'entwuerfe' && !data.entity}
        <details>
          <summary>Auf diesem Gerät</summary>
          <p>Lokale Notizen für Paten-Updates erstellen oder die Übertragung fortsetzen.</p>
          <a href={base + '/offline'}>Lokale Notizen und Uploads öffnen</a>
        </details>
        <details>
          <summary>Offene Chats ({data.chats.length})</summary>
          <small
            >Hier kannst du auch noch nicht eingereichte Eingaben fortsetzen. Ein Chat ist kein
            veröffentlichter Inhalt.</small
          >
          {#each data.chats as chat (chat.id)}<button class="chat" onclick={() => resume(chat.id)}
              >{chat.title}<small>{date(chat.updated)}</small></button
            >{:else}<p>Keine offenen Chats.</p>{/each}
        </details>
      {/if}
    {:else if data.tool === 'ruecknahme'}
      {#each data.releases as r (r.version)}
        <article>
          <small>{kinds[r.kind]} · {date(r.published)}</small>
          <strong>{r.title} <IdHint value={r.version} label="Version" /></strong>
          {#if !data.entity}<p>{r.body.slice(0, 100)}</p>
            <a href={path + '?entity=' + r.version}>Reichweite prüfen</a>
          {:else}
            <p>{r.body}</p>
            {#if r.kind === 'story'}<p>
                Beim Zurückziehen verschwindet die Geschichte von der Website. Die Version bleibt im
                Verlauf erhalten. Es wird keine E-Mail verschickt. Bereits erstellte Kopien bleiben
                bestehen.
              </p>
            {:else}
              <p>
                {r.personal ? 'Persönliche Nachricht' : 'Paten-Update'} · {data.readers.length} Leseberechtigte
                bei Freigabe. Bereits versandte E-Mails können nicht zurückgerufen werden.
              </p>
              <details>
                <summary>Empfänger und Versand</summary>
                {#each data.readers as person (person.email)}<p>
                    {person.email} · {person.state
                      ? (delivery[person.state] ?? person.state)
                      : 'Keine E-Mail'}
                  </p>{/each}
              </details>
              <p>
                Das Update verschwindet aus der privaten Timeline. Text und Anhänge werden gesperrt.
                Prüfe bei einer Korrektur die aktuelle Zielgruppe und füge Medien bei Bedarf neu
                hinzu. Über E-Mails entscheidest du bei der Freigabe.
              </p>
            {/if}
            <form method="POST" action="?/withdraw">
              <input type="hidden" name="version" value={r.version} />
              <label
                >Interner Grund<textarea required maxlength="500" name="reason"></textarea></label
              >
              <label
                >Nächster Schritt<select name="choice" required
                  ><option value="">Bitte wählen</option><option value="hide"
                    >Nur zurückziehen</option
                  ><option value="correct">Zurückziehen und Korrektur öffnen</option></select
                ></label
              >
              <ConfirmButton
                label="Zurückziehen"
                question="Jetzt den bisherigen Zugriff sperren?"
                value="withdraw"
              />
            </form>
          {/if}
        </article>
      {:else}<p>Keine passende Veröffentlichung.</p>{/each}
    {:else if data.tool === 'seiten'}
      <p>
        Bei jeder Veröffentlichung unter „Webseiten“ speichert Kai automatisch eine Version des
        Seitentexts. Sobald du eine neuere Fassung veröffentlichst, kannst du die ältere hier als
        Entwurf übernehmen. Die aktuelle Seite bleibt bis zur Freigabe online.
      </p>
      {#each data.pages as r (r.version)}
        <article>
          <strong
            >{r.section} · {date(r.published)} <IdHint label="Version" value={r.version} /></strong
          >
          {#if r.live && r.old}
            {#each locales as lang (lang)}
              <details>
                <summary
                  >{languages[lang]} · {JSON.stringify(r.live[lang]) === JSON.stringify(r.old[lang])
                    ? 'Unverändert'
                    : 'Geändert'}</summary
                >
                <StoryChanges
                  before={r.live[lang]?.join('\n') ?? 'Deutscher Ersatztext'}
                  after={r.old[lang]?.join('\n') ?? 'Deutscher Ersatztext'}
                />
              </details>{/each}
            {#if r.busy}<p>Bitte zuerst den offenen Entwurf abschließen oder verwerfen.</p>
            {:else}<form method="POST" action="?/recover">
                <input type="hidden" name="version" value={r.version} /><input
                  type="hidden"
                  name="base"
                  value={r.base}
                /><button class="action" name="confirm" value="recover"
                  >Als neuen Entwurf übernehmen</button
                >
              </form>{/if}
          {:else}<a href={path + '?entity=' + r.version}>Mit aktueller Seite vergleichen</a>{/if}
        </article>
      {:else}<p>Noch keine frühere Seitenversion verfügbar.</p>{/each}
    {:else if data.tool === 'sprachen'}
      <p>
        Fehlende Übersetzungen und geänderte Originale. Kai übersetzt die offenen Texte eines
        Eintrags mit OpenAI. Erst deine Freigabe veröffentlicht sie.
      </p>
      <label
        >Titel oder Katze<input
          type="search"
          {@attach liveSearch((v) => {
            search = v
            visible = 8
          })}
        /></label
      >
      <label
        >Zielsprache<select bind:value={filter} onchange={() => (visible = 8)}
          ><option value="">Alle Sprachen</option>{#each alternatives as lang (lang)}<option
              value={lang}>{languages[lang]}</option
            >{/each}</select
        ></label
      >
      <small role="status"
        >{results.length === 1 ? '1 Eintrag' : results.length + ' Einträge'}</small
      >
      {#each results.slice(0, visible) as r (r.version)}
        <article>
          <small
            >{kinds[r.kind]} · {r.published ? 'Veröffentlicht' : 'Entwurf'} · {date(
              r.changed,
            )}</small
          >
          <strong>{r.title} <IdHint value={r.version} label="Version" /></strong>
          {#each r.gaps as gap (gap.lang)}
            <small
              >{languages[gap.lang]} · {gap.missing.length} offen{gap.missing.some(
                (m) => m.reason === 'Original geändert',
              )
                ? ' · Original geändert'
                : ''}</small
            >
          {/each}
          {#if requests[r.version]?.patch}
            <button onclick={() => review(editPath(r), r.version, requests[r.version].patch!)}
              >Prüfen und veröffentlichen</button
            >
          {:else}
            <button
              disabled={requests[r.version]?.loading}
              aria-busy={!!requests[r.version]?.loading}
              onclick={() => generate(r)}
            >
              {#if requests[r.version]?.loading}<span class="spinner"></span> Wird übersetzt …{:else}Übersetzen{/if}
            </button>
          {/if}
          {#if requests[r.version]?.error}<small role="alert">{requests[r.version].error}</small
            >{/if}
          <details>
            <summary>Manuell bearbeiten</summary>
            {#each r.gaps as gap (gap.lang)}
              <a
                href={base +
                  editPath(r) +
                  '?queue=1&lang=' +
                  gap.lang +
                  '&translate=' +
                  gap.missing.map((m) => m.name).join('-')}>Auf {languages[gap.lang]} bearbeiten</a
              >
            {/each}
          </details>
        </article>
      {:else}<p>Keine offenen Übersetzungen für diese Auswahl.</p>{/each}
      {#if visible < results.length}<button class="chip" onclick={() => (visible += 8)}
          >Mehr anzeigen ({results.length - visible})</button
        >{/if}
    {:else if data.tool === 'wochenplan'}
      {#each data.postponed as reminder (reminder.id)}
        <form class="later" method="POST" action="?/undoReminder">
          <input type="hidden" name="animal" value={reminder.id} /><input
            type="hidden"
            name="until"
            value={reminder.until}
          />
          <strong>{reminder.title}</strong><span
            >Wieder auf der Liste am {reminderTime('de', reminder.until!)} Uhr</span
          >
          <button class="chip">Jetzt wieder anzeigen</button>
        </form>
      {/each}
      {#if data.plan.length}<p>
          Für diese Katzen warten Paten seit mindestens 30 Tagen auf Neuigkeiten.
        </p>{/if}
      {#if data.plan.length > 3}<input
          type="search"
          aria-label="Wartende Katzen suchen"
          placeholder="Katze suchen"
          bind:value={plannerQuery}
        />{/if}
      {#each waitingCats as cat (cat.id)}
        <article class="waiting">
          <a href={base + '/entwuerfe/' + (cat.details?.draft ?? 'neu?animal=' + cat.id)}>
            <img src={portraits.get(cat.id) ?? placeholderIcon} loading="lazy" alt="" />
            <span
              ><strong>{cat.title}</strong>
              <small
                >Seit {cat.days} Tagen · {cat.total === 1
                  ? '1 Person wartet'
                  : cat.waiting.length + ' von ' + cat.total + ' warten'}</small
              >
              <b>{cat.details?.draft ? 'Entwurf fortsetzen' : 'Paten-Update schreiben'} →</b>
            </span>
          </a>
          {#if cat.details?.last}<details>
              <summary>Letztes Update</summary>
              <p>{cat.details.last}</p>
            </details>{:else}<small>Noch kein gemeinsames Update</small>{/if}
          <form method="POST" action="?/remind">
            <input type="hidden" name="animal" value={cat.id} /><button class="chip"
              >In 24 Stunden erinnern</button
            >
          </form>
          <details>
            <summary>Wer wartet?</summary>
            <IdHint value={cat.id} label="Katze" />
            {#each cat.waiting as email (email)}<p>{email}</p>{/each}
          </details>
        </article>
      {:else}<p>
          {data.plan.length
            ? 'Keine passende Katze.'
            : data.postponed.length
              ? 'Alle anderen sind auf dem Laufenden.'
              : 'Im Moment wartet niemand seit 30 Tagen auf ein Paten-Update.'}
        </p>{/each}
    {:else if data.tool === 'zahlungen'}
      <p>
        Kai löst keine Zahlung aus. Schliesse den Fall erst ab, wenn der Zahlungsanbieter ihn
        bestätigt hat.
      </p>
      {#each data.cases as c (c.source)}
        <article>
          <small
            >{c.method} · {c.currency}
            {(c.amount / 100).toFixed(2)} · {c.settled
              ? 'Abgeschlossen'
              : c.ticket
                ? 'Übergeben'
                : 'Offen'}</small
          >
          <strong>{paymentLabel(c.reason)}</strong>
          <small>Referenz <IdHint value={c.reference} label="Referenz" /></small>
          {#if !data.entity}<a href={path + '?entity=' + c.source}>Fall öffnen</a>
          {:else}
            {#if c.linked}<a href={base + '/beitraege/' + c.intent}>Buchungen und Vertragsstatus</a
              >{/if}
            {#if c.expected}<p>
                Vereinbarte Erstattung · {c.currency}
                {(c.expected / 100).toFixed(2)}
              </p>{/if}
            {#if c.ticket}<p>Anbieterfall <IdHint value={c.ticket} label="Anbieterfall" /></p>{/if}
            {#if c.settled}<p>
                {c.outcome === 'refund'
                  ? 'Erstattung'
                  : c.outcome === 'cancelled'
                    ? 'Kündigung'
                    : 'Zuordnung'} bestätigt · {date(c.settled)}{#if c.proof}<IdHint
                    label="Beleg"
                    value={c.proof}
                  />{/if}
              </p>
            {:else}
              <p>
                {c.kind === 'stop'
                  ? 'Stopp beim Anbieter prüfen. Eine Kündigung allein ist keine Erstattung.'
                  : c.kind === 'gift'
                    ? 'Restguthaben und Vereinbarung mit der schenkenden Person prüfen.'
                    : 'Referenz, Betrag und Zuordnung beim Anbieter klären.'} Erstattungen nur durch die
                berechtigte Person bei {c.method} veranlassen. Vorher bestehende Vorgänge prüfen.
              </p>
              <form method="POST" action={c.ticket ? '?/settle' : '?/handoff'}>
                <input type="hidden" name="version" value={c.source} />
                {#if c.kind === 'gift' && !c.ticket}
                  <label
                    >Vereinbarter Erstattungsbetrag in {c.currency}<input
                      name="amount"
                      required
                      inputmode="decimal"
                      maxlength="10"
                    /></label
                  >
                {/if}
                <label
                  >{c.ticket
                    ? 'Belegreferenz des bestätigten Ereignisses'
                    : 'Externe Fallnummer nach Übergabe'}<input
                    required
                    maxlength="160"
                    name="ticket"
                  /></label
                >
                <ConfirmButton
                  value={c.ticket ? 'settle' : 'handoff'}
                  label={c.ticket ? 'Beleg prüfen und abschließen' : 'Übergabe dokumentieren'}
                  question={c.ticket
                    ? 'Mit dem bestätigten Beleg abschließen?'
                    : 'Übergabe an den Anbieter dokumentieren?'}
                />
              </form>
            {/if}{/if}
        </article>
      {:else}<p>Keine Fälle vorhanden.</p>{/each}
    {/if}
  {/if}
</section>

<style>
  .later {
    background: var(--kh-palette-mist);
    border-radius: 1rem;
    padding: 0.9rem;
    display: grid;
    gap: 0.45rem;
    margin-block: 0.6rem;
    justify-items: start;
  }
  .work .waiting {
    padding: 0;
    gap: 0;
    overflow: hidden;
  }
  .work .waiting a {
    display: grid;
    grid-template-columns: 58px minmax(0, 1fr);
    align-items: center;
    gap: 12px;
    padding: 14px;
    color: inherit;
    text-decoration: none;
    transition: background-color 0.2s;
  }
  .work .waiting a:is(:hover, :focus-visible) {
    background: var(--kh-surface-selected);
  }
  .waiting img {
    width: 58px;
    height: 64px;
    object-fit: cover;
    border-radius: 12px;
  }
  .waiting span {
    display: grid;
    gap: 4px;
  }
  .waiting small {
    font-weight: 550;
  }
  .waiting b {
    color: var(--kh-text-accent);
    font-size: var(--kh-size-label);
  }
  .waiting details {
    border-top: 1px solid var(--kh-border-divider);
    padding: 0 14px;
    font-size: var(--kh-size-label);
  }
  .waiting details[open] {
    padding-bottom: 12px;
  }

  .spinner {
    display: inline-block;
    width: 16px;
    height: 16px;
    border: 2px solid currentColor;
    border-right-color: transparent;
    border-radius: 50%;
    animation: turn 0.8s linear infinite;
  }
  @keyframes turn {
    to {
      transform: rotate(360deg);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .spinner {
      animation: none;
    }
  }
  details a {
    display: block;
  }

  .draftActions {
    display: flex;
    flex-wrap: wrap;
    gap: 0 12px;
    align-items: center;
    font-size: var(--kh-size-small);
  }
  .draftActions form {
    margin: 0;
  }
  .work details > summary::after {
    content: '＋';
    float: right;
  }
  .work details[open] > summary::after {
    content: '−';
  }
  .work details > summary {
    list-style: none;
  }
  .work details {
    border-top: 1px solid var(--kh-border-divider);
    padding-top: 6px;
  }
  .work details .chat {
    width: 100%;
    margin-top: 5px;
  }

  .work article form[action='?/archive'] :global(button.pill) {
    background: transparent;
    color: var(--kh-palette-rose);
    box-shadow: none;
    justify-self: start;
    padding-inline: 0.4rem;
  }
  .work,
  article,
  form,
  label,
  .chat {
    display: grid;
    min-width: 0;
    gap: 0.4rem;
    overflow-wrap: anywhere;
  }
  .work {
    gap: 0.6rem;
  }
  article,
  .chat {
    border: 1px solid var(--line, #ded7cd);
    border-radius: 1rem;
    padding: 0.65rem;
    background: white;
    text-align: left;
    color: inherit;
  }
  .work :is(h2, p) {
    margin: 0;
  }
  .work h2 {
    font-size: var(--kh-size-heading);
  }
  .work :is(button, input, textarea, select, a, summary) {
    max-width: 100%;
    min-width: 0;
    min-height: 44px;
    white-space: normal;
    cursor: pointer;
  }
  .work :is(a, summary) {
    align-content: center;
    font-weight: 800;
  }
  .work a {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .work input,
  .work textarea {
    cursor: text;
    width: 100%;
  }
</style>
