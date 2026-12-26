<script lang="ts">
  import { languages } from '$lib/association'
  import { money } from '$lib/giving'
  import type { Donor } from '$lib/direct'
  import type { PageProps } from './$types'
  let { data, form }: PageProps = $props()
  const path = $derived(data.prefix + '/admin/uebernahme')
  const labels = {
    draft: 'Entwurf',
    sending: 'Versand prüfen',
    sent: 'Eingeladen',
    failed: 'Versand fehlgeschlagen',
    accepted: 'Verbunden',
  }
  const status = (d: Pick<Donor, 'expired' | 'delivery'>) =>
    d.expired ? 'Abgelaufen' : labels[d.delivery]
  const d = $derived(data.selected)
  let search = $state('')
  let category = $state('')
  const shown = $derived(
    data.donors.filter(
      (row) =>
        (!category || status(row) === category) &&
        [row.name, row.email].join(' ').toLowerCase().includes(search.trim().toLowerCase()),
    ),
  )
  let editing = $state(false)
  let step = $state(1)
  let rows = $state<{ animal: string; starts: string; ends: string; amount: string }[]>([])
  let past = $state<{ date: string; amount: string; purpose: string }[]>([])
  let editor = $state<HTMLFormElement>(null!)
  let target: HTMLElement
  function begin() {
    rows =
      d?.terms.map((t) => ({ ...t, ends: t.ends ?? '', amount: (t.amount / 100).toFixed(2) })) ?? []
    past = d?.history.map((t) => ({ ...t, amount: (t.amount / 100).toFixed(2) })) ?? []
    editing = true
    move(1)
  }
  function move(next: number) {
    step = next
    target.scrollIntoView({ block: 'start' })
    target.focus({ preventScroll: true })
  }
  $effect(() => {
    void data.selected
    editing = false
    step = 1
  })
</script>

<div class="migration">
  <h2 bind:this={target} tabindex="-1">Bestehende Spender einladen</h2>
  {#if form?.problem}<p role="alert">{form.problem}</p>{/if}
  {#if !data.live}<p class="hint">
      Testbetrieb · Einladungen gehen nur ins interne Testpostfach.
    </p>{/if}
  {#if editing}
    <small>Schritt {step} von 3</small>
    <form
      bind:this={editor}
      method="post"
      action="?/prepare"
      autocomplete="off"
      onsubmit={(e) => {
        if (step === 1) {
          e.preventDefault()
          if (editor.reportValidity()) move(2)
        }
      }}
    >
      {#if d}<input type="hidden" name="version" value={d.version} />{/if}
      <fieldset hidden={step !== 1}>
        <legend>Wen möchtest du einladen?</legend>
        <p>Verwende die persönliche E-Mail-Adresse der Person. Sie bestätigt damit ihren Zugang.</p>
        <label
          >Vor- und Nachname<input
            name="donorName"
            required
            maxlength="120"
            value={d?.name ?? ''}
          /></label
        >
        <label
          >E-Mail-Adresse<input
            type="email"
            name="email"
            required
            maxlength="254"
            value={d?.email ?? ''}
          /></label
        >
        <label
          >Sprache der Einladung<select name="language" value={d?.language ?? 'de-CH'}
            >{#each Object.entries(languages) as [key, label] (key)}<option value={key}
                >{label}</option
              >{/each}</select
          ></label
        >
        <label
          >Telefon · optional<input
            type="tel"
            name="phone"
            maxlength="45"
            value={d?.phone ?? ''}
          /></label
        >
        <label
          >Postadresse · optional<textarea
            name="address"
            maxlength="500"
            rows="2"
            value={d?.address ?? ''}
          ></textarea></label
        >
        <button
          type="button"
          class="action"
          onclick={() => {
            if (editor.reportValidity()) move(2)
          }}>Weiter zur Unterstützung →</button
        >
      </fieldset>
      <fieldset hidden={step !== 2} disabled={step !== 2}>
        <legend>Wie hilft die Person bisher?</legend>
        <p>
          Erfasse die vereinbarten Monatsbeträge und bereits erhaltene Spenden getrennt. Bitte keine
          Bankdaten eintragen. Beim Wechsel zur Onlinezahlung schlagen wir den bisherigen
          Monatsbetrag vor, mindestens CHF 15. Nur die Person selbst kann ihren Namen öffentlich
          freigeben.
        </p>
        {#each rows as row, i (row)}
          <div class="entry">
            <label
              >Katze · Ort<select required name="animal" bind:value={row.animal}
                ><option value="">Bitte auswählen</option>
                {#each data.roster as cat (cat.id)}<option value={cat.id}
                    >{cat.name} · {cat.location} · {cat.id.slice(-6)}</option
                  >{/each}</select
              ></label
            >
            <label
              >CHF pro Monat<input
                name="amount"
                required
                inputmode="decimal"
                bind:value={row.amount}
              /></label
            >
            <label
              >Beginn<input
                name="starts"
                type="date"
                max={data.today}
                required
                bind:value={row.starts}
              /></label
            >
            <label
              >Letzter Tag · optional<input
                name="ends"
                type="date"
                min={row.starts}
                bind:value={row.ends}
              /></label
            >
            <button type="button" onclick={() => rows.splice(i, 1)}>Patenschaft entfernen</button>
          </div>
        {/each}
        <button
          type="button"
          onclick={() => rows.push({ animal: '', amount: '15', starts: '', ends: '' })}
          >+ Patenschaft hinzufügen</button
        >
        {#each past as row, i (row)}
          <div class="entry">
            <label
              >Spendendatum<input
                required
                type="date"
                name="date"
                max={data.today}
                bind:value={row.date}
              /></label
            >
            <label
              >Spende in CHF<input
                required
                name="amountPast"
                inputmode="decimal"
                bind:value={row.amount}
              /></label
            >
            <label
              >Zweck · optional, für die Person sichtbar<input
                name="purpose"
                maxlength="150"
                bind:value={row.purpose}
              /></label
            >
            <button type="button" onclick={() => past.splice(i, 1)}>Spende entfernen</button>
          </div>
        {/each}
        <button type="button" onclick={() => past.push({ date: '', amount: '', purpose: '' })}
          >+ Frühere Spende hinzufügen</button
        >
        <button type="button" onclick={() => move(1)}>← Kontakt ändern</button>
        <button class="action" disabled={!rows.length && !past.length}
          >Entwurf speichern und prüfen</button
        >
      </fieldset>
      <button type="button" onclick={() => (editing = false)}>Abbrechen</button>
    </form>
  {:else if d}
    <a href={path}>← Alle Personen</a>
    <small>{d.delivery === 'draft' ? 'Schritt 3 von 3 · ' : ''}{status(d)}</small>
    <h3>{d.name}</h3>
    <div>{d.email} · {languages[d.language]}<br />{d.phone} {d.address}</div>
    {#if d.delivery === 'accepted'}
      <details>
        <summary>Kontaktdaten ändern</summary>
        <form method="post" action="?/change">
          <label>Name<input name="name" required maxlength="120" value={d.name} /></label>
          <label
            >Adresse<textarea name="address" maxlength="500" value={d.address}></textarea></label
          >
          <label>Telefon<input name="phone" maxlength="45" value={d.phone} /></label>
          <small>Die bestätigte E-Mail und der verknüpfte Account bleiben unverändert.</small>
          {@render confirmEdit(d, 'contact')}
        </form>
      </details>
      <details>
        <summary>Überweisungen prüfen und ergänzen</summary>
        <p>
          Nur tatsächlich eingegangene Zahlungen mit Bankreferenz erfassen. Eine Zusage allein zählt
          nicht als Zahlung.
        </p>
        {@render bank(d)}
        {#each data.payments as payment (payment.id)}
          <details>
            <summary>{payment.paid} · {money('de-CH', payment.amount)} korrigieren</summary>
            {@render bank(d, payment)}
          </details>
        {/each}
      </details>
      {#if data.prior.length}
        <details>
          <summary>Frühere Zeiträume</summary>
          {#each data.prior as item (item.id)}<p>
              {item.label} · {item.starts} – {item.ends} · {money('de-CH', item.amount)}
            </p>{/each}
        </details>
      {/if}
    {/if}
    {#each d.terms as term (term.animal)}
      <div class="entry">
        <strong>{term.label} · {money('de-CH', term.amount)} pro Monat</strong>
        <span>Ab {term.starts}{term.ends ? ' bis ' + term.ends : ''}</span>
        {#if d.delivery === 'accepted' && !term.switched && term.status !== 'pending' && term.status !== 'review'}
          <details>
            <summary>Monatsbeitrag ändern oder wieder aufnehmen</summary>
            <form method="post" action="?/change">
              <input type="hidden" name="animal" value={term.animal} />
              <label
                >Neuer Zeitraum ab<input
                  type="date"
                  name="date"
                  required
                  min={term.starts}
                  max={data.today}
                /></label
              >
              <label
                >CHF pro Monat<input
                  name="value"
                  required
                  inputmode="decimal"
                  value={(term.amount / 100).toFixed(2)}
                /></label
              >
              <small
                >Der bisherige Zeitraum bleibt erhalten. Der neue Zeitraum läuft ohne Enddatum per
                Überweisung.</small
              >
              {@render confirmEdit(d, 'term')}
            </form>
          </details>
          {#if !term.ends || term.ends >= data.today}
            <details>
              <summary>Zeitraum beenden oder pausieren</summary>
              <form method="post" action="?/change">
                <input type="hidden" name="animal" value={term.animal} />
                <label
                  >Letzter unterstützter Tag<input
                    type="date"
                    name="date"
                    required
                    min={term.starts}
                    max={data.today}
                    value={data.today}
                  /></label
                >
                {@render confirmEdit(d, 'pause')}
              </form>
            </details>
          {/if}
        {/if}
        {#if term.switched}Onlinezahlung bestätigt
        {:else if term.status === 'pending' || term.status === 'review'}Onlinezahlung in Prüfung
        {/if}
      </div>
    {/each}
    {#if d.history.length}<strong>Frühere Spenden</strong>
      {#each d.history as item, i (i)}<div>
          {item.date} · {money('de-CH', item.amount)}
          {item.purpose}
        </div>{/each}
    {/if}
    {#if d.delivery === 'failed'}<p role="alert">
        Versand fehlgeschlagen. Prüfe die Adresse und die Mail-Einstellungen vor einem neuen
        Versuch.
      </p>{/if}
    {#if d.delivery !== 'accepted'}
      <p>
        Erst nach Anmeldung mit dieser Adresse und Bestätigung wird der Zugang freigeschaltet. Die
        bisherigen Zahlungen laufen separat weiter.
      </p>
      {#if d.delivery === 'draft' || d.delivery === 'failed'}
        <button onclick={begin}>Angaben ändern</button>
      {:else if d.sent}<p>
          Zuletzt verschickt am {new Date(d.sent).toLocaleDateString('de-CH')} · 14 Tage gültig
        </p>{/if}
      {#if data.attempt}
        <p>Versandreferenz · <code>{data.attempt.id}</code></p>
        {#if data.attempt.review}
          <p role="alert">
            Die E-Mail könnte bereits angekommen sein. Bitte prüfe die Referenz im Versandprotokoll.
            Bestätige den Versand nur, wenn der Mailserver die Nachricht angenommen hat. Bei einer
            Ablehnung kannst du die Einladung zurückziehen und neu versenden.
          </p>
          {@render change(d, 'confirmDelivery', 'Geprüften Versand bestätigen')}
        {:else}<p>Der Versand läuft. Bitte lade die Seite nach zwei Minuten erneut.</p>{/if}
      {/if}
      {#if data.preview && d.delivery !== 'sending'}
        <div class="letter">
          {#if data.check}<p>
              {data.check.agreements} Patenschaften · {data.check.transfers} frühere Spenden · {languages[
                data.check.language
              ]}
            </p>
            {#if !data.check.eligible}<p role="alert">
                Versand gesperrt. Bitte Lebensstatus und frühere Versandversuche prüfen.
              </p>{/if}
          {/if}
          <strong>{data.preview.subject}</strong>
          <p>{data.preview.text}</p>
        </div>
        {@render change(
          d,
          'invite',
          d.delivery === 'sent' ? 'Erneut einladen' : 'Einladung senden',
        )}
      {/if}
      {#if d.delivery === 'sent' || d.delivery === 'sending'}
        <details>
          <summary>Einladung zurückziehen</summary>{@render change(
            d,
            'withdraw',
            'Zurückziehen und bearbeiten',
          )}
        </details>
      {:else}
        <details>
          <summary>Entwurf löschen</summary>{@render change(d, 'remove', 'Endgültig löschen')}
        </details>
      {/if}
    {:else}<p>
        Die Person hat die Verknüpfung bestätigt. Ein Wechsel zur Onlinezahlung ist freiwillig.
      </p>{/if}
  {:else}
    <p>
      Ich begleite dich vom ersten Eintrag bis zur Einladung. Du kannst heute schon Entwürfe
      vorbereiten und die E-Mails später einzeln senden.
    </p>
    <button class="action" onclick={begin}>Person erfassen</button>
    <h3>Übersicht · {data.donors.length}</h3>
    <label>Name oder E-Mail suchen<input type="search" bind:value={search} /></label>
    <label
      >Status<select bind:value={category}
        ><option value="">Alle</option
        >{#each [...Object.values(labels), 'Abgelaufen'] as label (label)}<option>{label}</option
          >{/each}</select
      ></label
    >
    {#each shown as row (row.id)}<a class="entry" href={path + '?id=' + row.id}
        ><strong>{row.name}</strong>{row.email}<small>{status(row)} →</small></a
      >
    {:else}<p>Keine passenden Einträge.</p>{/each}
  {/if}
</div>
{#snippet confirmEdit(person: Donor, op: string)}
  <input type="hidden" name="version" value={person.version} /><input
    type="hidden"
    name="op"
    value={op}
  />
  <label class="confirm"
    ><input type="checkbox" required name="confirm" value="yes" /> Angaben geprüft</label
  >
  <button class="action">Änderung speichern</button>
{/snippet}
{#snippet bank(person: Donor, item?: PageProps['data']['payments'][number])}
  <form method="post" action="?/change">
    {#if item}<input type="hidden" name="entry" value={item.id} /><small>{item.reference}</small>
    {:else}<label>Bankreferenz<input name="reference" maxlength="120" required /></label>{/if}
    <label
      >Zahlungstag<input
        name="date"
        type="date"
        max={data.today}
        required
        value={item?.paid ?? data.today}
      /></label
    >
    <label
      >Betrag in CHF<input
        name="value"
        inputmode="decimal"
        required
        value={item ? (item.amount / 100).toFixed(2) : ''}
      /></label
    >
    <label>Zweck<input name="purpose" maxlength="150" value={item?.purpose ?? ''} /></label>
    {#if item}<label class="confirm"
        ><input type="checkbox" name="void" value="yes" />Fehleintrag stornieren</label
      >{/if}
    {@render confirmEdit(person, 'transfer')}
  </form>
{/snippet}
{#snippet change(person: Donor, op: string, label: string, animal?: string)}
  <form method="post" action="?/change">
    <input type="hidden" name="version" value={person.version} />
    <input type="hidden" name="op" value={op} />
    {#if op === 'invite'}
      <input type="hidden" name="proof" value={data.proof} />
      {#if data.assistant}<input type="hidden" name="kai" value="yes" />{/if}
    {/if}
    {#if animal}<input type="hidden" name="animal" value={animal} />{/if}
    <label class="confirm"
      ><input type="checkbox" required name="confirm" value="yes" />{op === 'invite'
        ? 'Adresse, Patenschaften und Spenden geprüft.'
        : 'Ich bestätige diesen Schritt.'}</label
    >
    <button class="action">{label}</button>
  </form>
{/snippet}

<style>
  code {
    overflow-wrap: anywhere;
  }
  .migration,
  form,
  fieldset:not([hidden]),
  .entry,
  label {
    display: grid;
    gap: 14px;
    min-width: 0;
    grid-template-columns: minmax(0, 1fr);
  }
  .migration {
    max-width: 640px;
    margin: auto;
    overflow-wrap: anywhere;
    padding: 8px 2px 40px;
    line-height: 1.5;
  }
  h2,
  h3,
  p,
  fieldset {
    margin: 0;
  }
  fieldset {
    border: 0;
    padding: 0;
  }
  fieldset[hidden] {
    display: none;
  }
  legend,
  h3 {
    font-size: 1.22rem;
    font-weight: 650;
    padding: 0 0 8px;
  }
  label,
  .entry {
    gap: 5px;
  }
  label {
    font-weight: 600;
  }
  input,
  textarea,
  select {
    width: 100%;
    min-width: 0;
    max-width: 100%;
    min-height: 44px;
    background: white;
    border: 1px solid #61756388;
    border-radius: 12px;
    padding: 10px;
    font: inherit;
    font-weight: 400;
  }
  .entry,
  .letter,
  .hint {
    background: var(--kh-palette-mist);
    color: inherit;
    padding: 15px;
    border-radius: 16px;
  }
  .letter {
    background: var(--kh-palette-cream);
    white-space: pre-line;
  }
  .letter p {
    margin-top: 12px;
  }
  small {
    color: var(--kh-text-accent);
    font-weight: 700;
  }
  .confirm {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .confirm input {
    width: 20px;
    min-height: 20px;
    flex-shrink: 0;
  }
  button,
  summary {
    min-height: 44px;
    cursor: pointer;
  }
  button:not(.action) {
    border-radius: 16px;
    background: var(--kh-palette-petal);
    padding: 10px;
  }
</style>
