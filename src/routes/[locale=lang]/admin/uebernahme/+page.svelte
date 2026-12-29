<script lang="ts">
  import CatLookup from '$lib/components/kai/CatLookup.svelte'
  import FormSection from '$lib/components/common/FormSection.svelte'
  import { tick } from 'svelte'
  import { languages } from '$lib/association'
  import { money } from '$lib/giving'
  import AccountSearch from './AccountSearch.svelte'
  import type { Donor, InvitationAccount } from '$lib/direct'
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
  const retry = $derived(
    form && 'assignment' in form
      ? (form.assignment as { animal: string; amount: string; date: string } | null)
      : null,
  )
  const taken = $derived(
    new Set([
      ...data.online.map((row) => row.animal),
      ...(d?.terms.map((row) => row.animal) ?? []),
    ]),
  )
  let newAnimal = $derived(retry?.animal ?? '')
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
  let mode = $state<'existing' | 'new' | null>(null)
  let account = $state<InvitationAccount | null>(null)
  const current = $derived(!d && mode === 'existing' ? (account?.online ?? []) : [])
  function unavailable(id: string, row: (typeof rows)[number]) {
    return (
      current.some((plan) => plan.animal === id) ||
      rows.some((other) => other !== row && other.animal === id)
    )
  }
  let rows = $state<
    { animal: string; starts: string; ends: string; amount: string; added?: boolean }[]
  >([])
  let past = $state<{ date: string; amount: string; purpose: string; added?: boolean }[]>([])

  function sponsorship(animal: string) {
    const cat = data.roster.find((item) => item.id === animal)
    return cat ? cat.name + ' · ' + cat.location : 'Patenschaft'
  }

  let assignments = $state<HTMLFieldSetElement>()
  async function add(field: 'animal' | 'date') {
    if (field === 'animal')
      rows.push({ added: true, animal: '', amount: '15', starts: '', ends: '' })
    else past.push({ added: true, date: '', amount: '', purpose: '' })
    await tick()
    if (!assignments) return
    const inputs = assignments.querySelectorAll<HTMLElement>(`[name="${field}"]`)
    const input = inputs[inputs.length - 1]
    input.focus({ preventScroll: true })
    input.closest('.form-section')?.scrollIntoView({ block: 'nearest' })
  }
  let target: HTMLElement
  function begin() {
    rows =
      d?.terms.map((t) => ({ ...t, ends: t.ends ?? '', amount: (t.amount / 100).toFixed(2) })) ?? []
    past = d?.history.map((t) => ({ ...t, amount: (t.amount / 100).toFixed(2) })) ?? []
    editing = true
    target.scrollIntoView({ block: 'start' })
    target.focus({ preventScroll: true })
  }
  $effect(() => {
    void data.selected
    newAnimal = retry?.animal ?? ''
    editing = false
    mode = data.initial ? 'existing' : null
    account = data.initial ?? null
    rows = []
    past = []
  })
</script>

<div class="migration">
  <h2 bind:this={target} tabindex="-1">
    {data.management ? 'Einladungen verwalten' : 'Bestehende Spender einladen'}
  </h2>
  {#if form?.problem}<p role="alert">{form.problem}</p>{/if}
  {#if !data.live}<p class="hint">
      Testbetrieb · Einladungen gehen nur ins interne Testpostfach.
    </p>{/if}
  {#if !d && !data.management}
    <div class="pair choices" role="group" aria-label="Account der Person">
      <button type="button" aria-pressed={mode === 'existing'} onclick={() => (mode = 'existing')}
        >Hat einen Account</button
      >
      <button type="button" aria-pressed={mode === 'new'} onclick={() => (mode = 'new')}
        >Braucht einen Account</button
      >
    </div>
    {#if mode === 'existing' && !account}
      <AccountSearch {path} choose={(item) => (account = item)} />
    {:else if mode === 'new'}
      <p>
        Die Person erstellt ihren Account mit der Einladung und bestätigt die Verknüpfung selbst.
      </p>
    {/if}
  {/if}
  {#if editing || (!data.management && !d && (mode === 'new' || (mode === 'existing' && account)))}
    <form method="post" action="?/prepare" autocomplete="off">
      {#if data.management}<input type="hidden" name="management" value="yes" />{/if}
      {#if d}<input type="hidden" name="version" value={d.version} />{/if}
      {#if !d && mode === 'existing' && account}
        <input type="hidden" name="account" value={account.id} />
        <input type="hidden" name="email" value={account.email} />
        <div class="identity">
          <div><strong>{account.name || 'Account'}</strong><br />{account.email}</div>
          <button type="button" class="quiet" onclick={() => (account = null)}>Ändern</button>
        </div>
        {#if account.name.trim()}
          <input type="hidden" name="donorName" value={account.name} />
        {:else}
          <label>Vor- und Nachname<input name="donorName" required maxlength="120" /></label>
        {/if}
      {:else}
        {#if !d}<input type="hidden" name="account" value="new" />{/if}
        <div class="pair">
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
        </div>
      {/if}
      <label
        >Sprache der Einladung<select
          name="language"
          value={d?.language ?? (mode === 'existing' ? account?.language : null) ?? 'de-CH'}
          >{#each Object.entries(languages) as [key, label] (key)}<option value={key}
              >{label}</option
            >{/each}</select
        ></label
      >
      <FormSection title="Telefon und Adresse · optional">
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
      </FormSection>
      <fieldset bind:this={assignments}>
        <legend>Bisherige Unterstützung</legend>
        <p>Füge mindestens eine Patenschaft oder Spende hinzu. Bitte keine Bankdaten eintragen.</p>
        {#if current.length}
          <div class="existing">
            <strong>Schon online erfasst</strong>
            {#each current as plan (plan.id)}
              <a href={data.prefix + '/admin/beitraege/' + plan.id}>{sponsorship(plan.animal)} →</a>
            {/each}
          </div>
        {/if}
        {#each rows as row, i (row)}
          <FormSection
            open={!editing || !!row.added}
            title={sponsorship(row.animal) + (row.amount ? ' · CHF ' + row.amount : '')}
            ><div class="pair">
              <div class="wide">
                <CatLookup
                  cats={data.roster.filter((cat) => !unavailable(cat.id, row))}
                  choose={(id) => (row.animal = id)}
                /><label
                  >Katze · Ort<select required name="animal" bind:value={row.animal}
                    ><option value="">Bitte auswählen</option>
                    {#each data.roster as cat (cat.id)}<option
                        disabled={unavailable(cat.id, row)}
                        value={cat.id}>{cat.name} · {cat.location} · {cat.id.slice(-6)}</option
                      >{/each}</select
                  ></label
                >
              </div>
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
                >Ende · optional<input
                  name="ends"
                  type="date"
                  min={row.starts}
                  bind:value={row.ends}
                /></label
              >
              <button
                class="quiet"
                type="button"
                aria-label={'Patenschaft ' + (i + 1) + ' entfernen'}
                onclick={() => rows.splice(i, 1)}>Entfernen</button
              >
            </div></FormSection
          >
        {/each}
        {#each past as row, i (row)}
          <FormSection
            open={!editing || !!row.added}
            title={'Spende' +
              (row.amount ? ' · CHF ' + row.amount : '') +
              (row.date ? ' · ' + row.date.split('-').reverse().join('.') : '')}
            ><div class="pair">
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
              <label class="wide"
                >Zweck · optional, für die Person sichtbar<input
                  name="purpose"
                  maxlength="150"
                  bind:value={row.purpose}
                /></label
              >
              <button
                class="quiet"
                type="button"
                aria-label={'Spende ' + (i + 1) + ' entfernen'}
                onclick={() => past.splice(i, 1)}>Entfernen</button
              >
            </div></FormSection
          >
        {/each}
        <div class="pair additions">
          <button type="button" onclick={() => add('animal')}>+ Patenschaft</button>
          <button type="button" onclick={() => add('date')}>+ Spende</button>
        </div>
      </fieldset>
      {#if rows.length || past.length}
        <strong aria-live="polite"
          >{rows.length}
          {rows.length === 1 ? 'Patenschaft' : 'Patenschaften'} · {past.length}
          {past.length === 1 ? 'Spende' : 'Spenden'}</strong
        >
        <small
          >Keine Abbuchung. Onlinezahlungen und öffentliche Namensnennung bleiben freiwillig.</small
        >
        <button class="action">Entwurf speichern und prüfen</button>
      {/if}
      {#if editing}<button type="button" class="quiet" onclick={() => (editing = false)}
          >Abbrechen</button
        >{/if}
    </form>
  {:else if d && !data.management && (d.delivery === 'sent' || d.delivery === 'accepted' || d.delivery === 'sending')}
    <div class="entry" role="status">
      <strong>{status(d)} · {d.name}</strong>
      {d.email}
      <p>
        {d.delivery === 'sent' && !d.expired
          ? 'Die Einladung ist 14 Tage gültig.'
          : 'Den aktuellen Stand findest du unter „Einladungen verwalten“.'}
      </p>
    </div>
    <a class="action" href={path}>Weitere Person einladen</a>
  {:else if d}
    {#if data.management}<a class="back-link" href={path + '?verwaltung=1'}>Alle Einladungen</a
      >{/if}
    <small>{d.delivery === 'draft' ? 'Einladung prüfen · ' : ''}{status(d)}</small>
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
      <details open={data.section === 'assign' || !!retry}>
        <summary>Patenschaft hinzufügen</summary>
        <p>
          Nur vereinbarte Patenschaften per Überweisung eintragen. Ab dem gewählten Datum sind die
          gemeinsamen Updates sichtbar. Es wird nichts abgebucht.
        </p>
        {#if taken.size}
          <div class="existing">
            <strong>Schon erfasst</strong>
            {#each data.online as row (row.id)}
              <a href={data.prefix + '/admin/beitraege/' + row.id}>{row.label} · Online →</a>
            {/each}
            {#each d.terms.filter((term) => !data.online.some((o) => o.animal === term.animal)) as term (term.animal)}
              <button
                type="button"
                class="chip"
                onclick={(event) =>
                  event.currentTarget
                    .closest('.migration')
                    ?.querySelector('#term-' + term.animal)
                    ?.scrollIntoView({ block: 'center', behavior: 'smooth' })}
                >{term.label} · Überweisung ↓</button
              >
            {/each}
          </div>
        {/if}
        <form method="post" action={'?/change&id=' + d.id + '&section=assign'}>
          <CatLookup
            cats={data.roster.filter((cat) => !taken.has(cat.id))}
            choose={(id) => (newAnimal = id)}
          />
          <label
            >Katze · Ort<select name="animal" required bind:value={newAnimal}
              ><option value="">Bitte auswählen</option>
              {#each data.roster as cat (cat.id)}
                <option value={cat.id} disabled={taken.has(cat.id)}
                  >{cat.name} · {cat.location} · {cat.id.slice(-6)}{taken.has(cat.id)
                    ? ' · schon erfasst'
                    : ''}</option
                >{/each}</select
            ></label
          >
          <label
            >Beginn<input
              type="date"
              name="date"
              min="1900-01-01"
              max={data.today}
              value={retry?.date ?? data.today}
              required
            /></label
          >
          <label
            >CHF pro Monat<input
              name="value"
              value={retry?.amount ?? '15'}
              inputmode="decimal"
              required
            /></label
          >
          {@render confirmEdit(d, 'assign')}
        </form>
      </details>
      <details open={data.section === 'transfer'}>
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
      <div class="entry" id={'term-' + term.animal}>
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
      {#if d.delivery === 'sent' || d.delivery === 'sending'}
        <details>
          <summary>Einladung zurückziehen</summary>
          <p>Die Einladung wird sofort ungültig. Die Angaben bleiben als Entwurf erhalten.</p>
          {@render change(d, 'withdraw', 'Einladung zurückziehen und als Entwurf behalten')}
        </details>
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
          {#if d.delivery === 'sent'}
            <details>
              <summary>Vorschau der Einladung</summary><strong>{data.preview.subject}</strong>
              <p>{data.preview.text}</p>
            </details>
          {:else}
            <strong>{data.preview.subject}</strong>
            <p>{data.preview.text}</p>
          {/if}
        </div>
        {@render change(
          d,
          'invite',
          d.delivery === 'sent' ? 'Einladung erneut senden' : 'Einladung senden',
        )}
      {/if}
      {#if data.management && (d.delivery === 'draft' || d.delivery === 'failed')}
        <details>
          <summary>Entwurf löschen</summary>{@render change(d, 'remove', 'Endgültig löschen')}
        </details>
      {/if}
    {:else}<p>
        Die Person hat die Verknüpfung bestätigt. Ein Wechsel zur Onlinezahlung ist freiwillig.
      </p>{/if}
  {/if}
  {#if !d && data.management}
    <div class="pair">
      <label>Name oder E-Mail suchen<input type="search" bind:value={search} /></label>
      <label
        >Status<select bind:value={category}
          ><option value="">Alle</option
          >{#each [...Object.values(labels), 'Abgelaufen'] as label (label)}<option>{label}</option
            >{/each}</select
        ></label
      >
    </div>
    <small role="status">{shown.length} von {data.donors.length} Einträgen</small>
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
    {#if data.management}<input type="hidden" name="management" value="yes" />{/if}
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
  .existing {
    display: grid;
    justify-items: start;
    gap: 0.4rem;
    border-radius: 1rem;
    background: var(--kh-palette-mist);
    padding: 0.85rem;
    margin-block: 0.65rem;
  }
  code {
    overflow-wrap: anywhere;
  }
  .migration,
  form,
  fieldset,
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

  legend,
  h3 {
    font-size: var(--kh-size-heading);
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
  .migration {
    container-type: inline-size;
    width: 100%;
    gap: 10px;
  }
  form,
  fieldset {
    gap: 10px;
  }
  .pair {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
    align-items: end;
  }
  .wide {
    grid-column: 1/-1;
  }
  .entry,
  .hint {
    padding: 10px 12px;
  }
  .hint,
  fieldset p {
    font-size: var(--kh-size-label);
  }
  .identity {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    background: var(--kh-palette-mist);
    padding: 8px 12px;
    border-radius: 14px;
  }
  .choices,
  .additions {
    align-items: stretch;
  }
  .migration button {
    min-height: 44px;
    padding: 9px 10px;
    line-height: 1.25;
    transition:
      background-color 0.18s,
      color 0.18s;
  }
  .choices button {
    background: white;
    color: var(--kh-text-accent);
    border: 1px solid currentColor;
  }
  .choices button[aria-pressed='true'],
  .additions button {
    background: var(--kh-palette-pine);
    color: white;
    border-color: transparent;
  }
  .migration button.quiet {
    color: var(--kh-text-accent);
    background: transparent;
    width: auto;
    padding-inline: 6px;
    justify-self: start;
  }
  .identity button {
    flex-shrink: 0;
  }
  summary {
    display: list-item;
    color: var(--kh-text-accent);
    font-weight: 700;
    padding: 10px 0;
  }
  details > :not(summary) {
    margin-top: 8px;
  }
  @media (hover: hover) {
    .migration button:hover {
      background: var(--kh-palette-berry);
      color: white;
    }
    .migration button.quiet:hover {
      background: var(--kh-palette-petal);
      color: var(--kh-text-accent);
    }
  }
  @container (max-width: 315px) {
    .pair:not(.choices, .additions) {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  @container (max-width: 370px) {
    .choices button,
    .additions button {
      padding-inline: 4px;
      font-size: var(--kh-size-label);
      border-radius: 17px;
    }
  }
</style>
