<script lang="ts">
  import IdHint from '$lib/components/common/IdHint.svelte'
  import { assistantName } from '$lib/kai/workspace'
  import Postcard from '$lib/Postcard.svelte'
  import { money, when } from '$lib/giving'
  import { mediaURL } from '$lib/profile'
  let { data, form } = $props()
  let cat = $derived(data.cat),
    root = $derived(data.prefix + '/admin'),
    path = $derived(root + '/gedenken/' + data.animal)
  const labels: Record<string, string> = {
    direct: 'Patenschaft per Überweisung',
    sponsor: 'Patin oder Pate',
    buyer: 'Schenkende Person',
    recipient: 'Beschenkte Person',
    balance: 'Restlaufzeit des Geschenks',
    pending: 'Offene Zahlung',
  }
</script>

<h1>{cat.died ? 'Abschied von' : 'Lebensstatus von'} <em>{cat.name || 'Mitfutter-Katze'}</em></h1>
{#if !cat.died}
  <section class="paper">
    <strong>Kein Todesfall erfasst</strong>
    <p>
      Hier koordiniert das Team nach einem bestätigten Todesfall die Kündigungen, offene Geschenke
      und persönliche Gespräche mit den Paten.
    </p>
    {#if !data.assistant}<p>
        Nur wenn der Tod bestätigt ist, öffne „{assistantName}“ und wähle „Hier weiterarbeiten“. Das
        Öffnen dieser Seite ändert nichts.
      </p>
      <a href={root + '/katzen/' + data.animal}>Zum Katzenprofil</a>{/if}
  </section>
{/if}
<p>{cat.location} · <IdHint value={data.animal} label="Katze" /> · Nur für die Redaktion</p>
{#if form?.problem}<p role="alert">{form.problem}</p>{/if}
{#if !cat.died}
  <div class="split">
    <section class="paper">
      {#if data.plan}
        <p>
          Vorschau für heute · {data.plan.direct} direkte und {data.plan.sponsor} Online-Patenschaften,
          {data.plan.gifts} Geschenke mit Restlaufzeit. Für jedes Geschenk prüfen wir Guthaben, Käufer
          und Empfänger separat.
        </p>
        <p>
          {data.plan.pending} offene Zahlungen · {data.plan.cases} Zahlungsfälle. Der tatsächliche Todestag
          bestimmt die endgültige Liste.
        </p>
      {/if}
      <h2>Was passiert bei der Erfassung?</h2>
      <p>
        Das Profil wird ausgeblendet. Neue Patenschaften, Abbuchungen und Routinebenachrichtigungen
        stoppen. Wir fordern alle Kündigungen an und sperren offene Einladungen.
      </p>
      <p>
        Niemand erhält automatisch eine Todesnachricht. Die Gedenkseite wird separat freigegeben.
      </p>
      {#if data.assistant && !data.confirm && !form?.problem}<a
          class="action"
          href={path + '?step=confirm'}>Todesfall prüfen</a
        >
      {:else if data.assistant}<form method="POST" action="?/record">
          <label
            >Standort aus dem Profil bestätigen<input
              name="location"
              required
              maxlength="100"
              autocomplete="off"
              placeholder={cat.location}
            /></label
          >
          <small
            >Gib „{cat.location}“ ein, um die richtige Katze zu bestätigen. Gemeint ist der Standort
            im Profil, nicht der Sterbeort.</small
          >
          <label>Todestag<input type="date" name="died" max={cat.today} required /></label>
          <label
            >Letzte acht Zeichen der Kennung eingeben<input
              name="identity"
              required
              autocomplete="off"
            /></label
          >
          <IdHint value={data.animal.slice(-8)} label="Bestätigungscode" />
          <label class="choice"
            ><input name="confirm" type="checkbox" value="stop" required />Identität, Profilstandort
            und Todestag geprüft. Dieser Schritt kann hier nicht rückgängig gemacht werden.</label
          >
          <button>Todesfall verbindlich erfassen</button>
          <a href={path}>Abbrechen</a>
        </form>{/if}
    </section>
    {#if cat.photo && cat.listed}<Postcard
        src={mediaURL(cat.photo)}
        caption={(cat.name ?? '') + ' · ' + cat.location}
        city={cat.location}
        alt={cat.alt ?? ''}
      />{/if}
  </div>
{:else}
  <p>Privat erfasst · Todestag {cat.died} · Keine automatische Mitteilung</p>
  <section class="paper">
    <h2>Kündigungen</h2>
    {#each data.agreements as plan (plan.contract)}
      <div class="row">
        <a href={root + '/beitraege/' + plan.contract}>{plan.method} →</a><IdHint
          label="Patenschaft"
          value={plan.contract}
        />
        {#if plan.state === 'cancelled'}<strong>Kündigung bestätigt</strong>
        {:else}
          {#if plan.failure || plan.attempts >= 5}<p role="alert">
              {plan.method} · Kündigung fehlgeschlagen. Zuständige Person informieren und beim Anbieter
              prüfen.
            </p>{/if}
          <p>
            Bestätigung ausstehend · {plan.attempts >= 5
              ? 'Automatische Versuche beendet'
              : 'Nächste Prüfung ' + when(data.locale, plan.due)}
          </p>
          {#if data.assistant}<form method="POST" action="?/retry">
              <input type="hidden" name="contract" value={plan.contract} /><button
                >Erneut anfordern</button
              >
            </form>{/if}
        {/if}
      </div>
    {:else}<p>Keine Verträge.</p>{/each}
    {#each data.pending as item (item.id)}<a href={root + '/beitraege/' + item.id}
        >Offenen Zahlungseingang prüfen →</a
      >{/each}
  </section>
  <h2>Geschenke und persönlicher Kontakt</h2>
  <p>
    Bitte zuerst persönlich Kontakt aufnehmen. Bei Geschenken die Übergabe mit der schenkenden
    Person klären. Hier wird weder Geld übertragen noch eine Nachricht versendet.
  </p>
  <div class="grid">
    {#each data.tasks as task (task.id)}
      <section class="paper">
        <h3>
          {labels[task.kind] ?? 'Zahlungsfall'}<IdHint label="Patenschaft" value={task.contract} />
        </h3>
        {#if task.contact}<p>{task.contact}</p>{:else if task.kind === 'recipient'}<p>
            Über die schenkende Person klären.
          </p>{/if}
        {#if task.start}<p>
            {task.start} – {task.last} · Gesamtbetrag {money(data.locale, task.rappen)}
          </p>{/if}
        {#if task.reason}<p>{task.reason}</p>{/if}
        {#if task.kind === 'direct'}<p>
            Bitte persönlich klären, ob der Dauerauftrag bei der Bank beendet wurde. Eine andere
            Katze nur auf ausdrücklichen Wunsch auswählen.
          </p>{:else}<a href={root + '/beitraege/' + task.contract}>Beitrag prüfen →</a>{/if}
        {#if task.completed}
          <p>{task.resolution}</p>
          <small>{task.editor} · {when(data.locale, task.completed)}</small>
        {:else if data.assistant}<form method="POST" action="?/complete">
            <input type="hidden" name="task" value={task.id} />
            <label
              >Ergebnis dokumentieren<input
                name="resolution"
                required
                maxlength="500"
                autocomplete="off"
              /></label
            >
            <label class="choice"
              ><input name="confirm" value="done" type="checkbox" required />{task.kind ===
              'balance'
                ? 'Restlaufzeit geklärt'
                : task.kind === 'pending' || task.reason
                  ? 'Zahlung geklärt'
                  : 'Persönlich erreicht'}</label
            >
            <button>Abschluss speichern</button>
          </form>{/if}
      </section>
    {:else}<p>Keine Aufgaben.</p>{/each}
  </div>
  <p role="status">
    {cat.ready
      ? 'Alle Aufgaben abgeschlossen.'
      : 'Freigabe gesperrt, bis alle Aufgaben erledigt und Kündigungen bestätigt sind.'}
  </p>
  {#if cat.published}<a href={data.prefix + '/erinnerung/' + data.animal}>Gedenkseite ansehen →</a>
  {:else if data.assistant && cat.ready}<a class="action" href={path + '/seite'}
      >Gedenkseite vorbereiten</a
    >{/if}
{/if}

<style>
  .row {
    border-bottom: 1px solid var(--kh-palette-cream);
    padding: 12px 0;
  }
  .row a,
  .paper a:not(.action) {
    color: var(--kh-palette-rose);
    margin-right: 1rem;
  }
  h2 {
    font:
      400 var(--kh-size-card) Georgia,
      serif;
    color: inherit;
    letter-spacing: -0.04em;
  }
  .grid {
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
  }
</style>
