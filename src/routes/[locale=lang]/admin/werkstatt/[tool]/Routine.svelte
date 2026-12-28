<script lang="ts">
  import { routePrefix } from '$lib/routePrefix'
  import { liveSearch } from '$lib/navigation/liveSearch'
  import FormSection from '$lib/components/common/FormSection.svelte'
  import HomePicks from '$lib/components/kai/HomePicks.svelte'
  import EntryPicker from '$lib/components/kai/EntryPicker.svelte'
  import ConfirmButton from '$lib/components/common/ConfirmButton.svelte'
  import HomeSelection from '$lib/HomeSelection.svelte'
  import { kinds, gallerySlots, storySlots } from '$lib/kai/kaiWork'
  import type { PageData } from './$types'
  import type { Locale } from '$lib/i18n'
  let {
    info,
    entity,
    path,
    locale,
  }: {
    info: NonNullable<PageData['routine']>
    entity: string | null
    path: string
    locale: Locale
  } = $props()
  let reviewing = $state(true)
  let replacement = $state('')
  let operation = $state('correct'),
    search = $state(''),
    target = $state(''),
    position = $state(0),
    limit = $state(12)
  const names = {
    location: 'Standort',
    personality: 'Persönlichkeit',
    chania: 'Chania',
    peristeri: 'Peristeri',
  }
  type Photo = Extract<typeof info, { tool: 'medien' }>['photos'][number]
  const src = (p: Photo) =>
    '/api/' +
    (p.kind === 'profile' ? 'media' : p.kind === 'story' ? 'stories' : 'campaigns') +
    '/' +
    p.version +
    '?w=480' +
    (p.slot ? '&shot=' + p.slot : '')
  let photos = $derived(info.tool === 'medien' ? info.photos : [])
  let results = $derived(
    photos.filter((p) =>
      (p.title + ' ' + p.alt).toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()),
    ),
  )
  let current = $derived(photos.find((p) => p.version === target && p.slot === position))
  let placements = $derived(photos.filter((p) => p.version === target))
  let home = $derived(info.tool === 'startseite' ? info.home : undefined)
  let selected = $derived(info.tool === 'medien' ? info.selected : undefined)
  const fields = ['chania', 'peristeri'] as const
  let campaign = $derived(home?.campaign?.id ?? '')
  let regions = $derived({
    chania: home?.highlights.chania?.version ?? '',
    peristeri: home?.highlights.peristeri?.version ?? '',
  })
  let choices = $derived(info.tool === 'startseite' ? info.choices : [])
  function titleFor(id: string) {
    return choices.find((c) => c.version === id)?.title.split(' · ')[0]
  }
</script>

{#snippet uses(p: Photo)}
  <article>
    <img src={src(p)} alt={p.alt} width="480" height="320" />
    <strong>{p.alt || p.title}</strong>
    <small>Öffentlich freigegeben · {new Date(p.published).toLocaleDateString('de-CH')}</small>
    <b>Verwendungen</b>
    {#each photos.filter((a) => a.checksum === p.checksum) as item (item.version + item.slot)}
      <span
        >{kinds[item.kind]} · {item.title}{item.slot ? ' · Galerie ' + item.slot : ''}{info.tool ===
          'medien' &&
        info.front.includes(item.version) &&
        !item.slot
          ? ' · Startseite'
          : ''}</span
      >
    {/each}
  </article>
{/snippet}
{#if info.tool === 'startseite' && home}
  {#if entity && reviewing}
    <h3>{home.published ? 'Freigegebene Auswahl' : 'Vorschau'}</h3>
    {#if home.gallery.length}
      <ol aria-label="Startseiten-Galerie">
        {#each home.gallery as cat (cat.id)}
          <li><img src={'/api/media/' + cat.version + '?w=480'} alt={cat.alt} />{cat.name}</li>
        {/each}
      </ol>
    {:else}<p>Die Startseite zeigt das allgemeine Titelbild.</p>{/if}
    <p>
      <strong>Hauptaktion</strong> · {home.campaign
        ? home.campaign.title + ' · ' + home.campaign.slug
        : home.choice.campaign
          ? 'Nicht mehr aktiv'
          : 'Automatische Auswahl'}
    </p>
    <HomeSelection {home} {locale} />
    {#if !home.stories.length && !home.highlights.chania && !home.highlights.peristeri}<p>
        Keine zusätzlichen Beiträge im Mittelpunkt.
      </p>{/if}
    <a
      href={(routePrefix() || '/') +
        '?homePreview=' +
        entity +
        (home.gallery.length
          ? '#deck'
          : home.campaign
            ? '#hauptaktion'
            : home.stories.length
              ? '#spotlight-title'
              : '#arbeit')}
      target="_blank"
      rel="noopener">Ganze Startseite ansehen ↗</a
    >
    {#if !home.published && home.valid}
      <button class="chip" type="button" onclick={() => (reviewing = false)}>Auswahl ändern</button>
      <form method="POST" action="?/releaseHome">
        <input type="hidden" name="version" value={entity} />
        <ConfirmButton
          label="Startseite freigeben"
          value="releaseHome"
          question="Diese Zusammenstellung jetzt öffentlich zeigen?"
        />
      </form>
    {:else if !home.published}<p>Die Auswahl hat sich geändert. Bitte neu zusammenstellen.</p>{/if}
    {#if home.published || !home.valid}<a href={path}>Startseite bearbeiten</a>{/if}
  {:else}
    <form method="POST" action="?/compose">
      <input type="hidden" name="base" value={home.base ?? ''} />
      <HomePicks
        title="Galerie"
        label="Katze"
        slots={gallerySlots}
        initial={home.gallery.map((c) => c.version)}
        choices={info.choices.filter((c) => c.kind === 'gallery')}
        hint="Bis zu drei Katzen mit offener Patenschaft. Die erste Karte liegt oben. Ohne Auswahl erscheint das allgemeine Titelbild."
      />
      <FormSection title="Hauptaktion" detail={titleFor(campaign) ?? 'Automatische Auswahl'}>
        {#if info.choices.some((c) => c.kind === 'campaign')}
          <label
            >Spendenaktion auf der Startseite
            <select name="campaign" bind:value={campaign}>
              <option value="">Automatisch auswählen</option>
              {#each info.choices.filter((c) => c.kind === 'campaign') as c (c.version)}
                <option value={c.version}>{c.title}</option>
              {/each}
            </select>
          </label>
          <small
            >Die Hauptaktion erscheint direkt nach der Wirkung des Monatsbeitrags und vor dem Team.
            Nach Aktionsende übernimmt automatisch die nächste aktive Aktion.</small
          >
        {:else}
          <p>Derzeit ist keine Spendenaktion aktiv.</p>
        {/if}
      </FormSection>
      <HomePicks
        title="Geschichten im Mittelpunkt"
        label="Geschichte"
        slots={storySlots}
        initial={home.stories.map((s) => s.version)}
        choices={info.choices.filter((c) => c.kind === 'story')}
        hint="Wähle bis zu drei veröffentlichte Geschichten für „Im Mittelpunkt“ unterhalb von „Unsere Arbeit“. Hat die erste Geschichte ein Foto, steht sie auch auf „Aktuelles“ ganz oben."
      />
      <FormSection
        title="Katzen im Mittelpunkt"
        detail={fields
          .map((key) => titleFor(regions[key]))
          .filter(Boolean)
          .join(' · ') || 'Keine Auswahl'}
      >
        <p>Zeige neben den Geschichten je eine Katze aus Chania und Peristeri.</p>
        {#each fields as key (key)}
          <EntryPicker
            label={names[key]}
            name={key}
            initial={regions[key]}
            onchoose={(value) => (regions = { ...regions, [key]: value })}
            choices={info.choices.filter((c) => c.kind === key)}
          />
        {/each}
      </FormSection>
      <button name="confirm" value="compose">Vorschau erstellen</button>
    </form>
  {/if}
{:else if info.tool === 'auswahl'}
  {#if !entity}
    <p>
      Eine Freigabe für alle betroffenen Profile. Korrekturen und Zusammenführungen gelten sofort.
      Entwürfe bleiben privat und behalten ihren Prüfstatus.
    </p>
    <nav>
      {#each ['location', 'personality'] as const as key (key)}<a
          aria-current={info.field === key ? 'true' : undefined}
          href={path + '?field=' + key}>{names[key]}</a
        >{/each}
    </nav>
    <details>
      <summary
        >{info.field === 'location' ? 'Standort hinzufügen' : 'Persönlichkeit hinzufügen'}</summary
      >
      <form method="POST" action="?/addOption">
        <input type="hidden" name="field" value={info.field} />
        <label
          >Neue Option<input
            name="value"
            required
            maxlength={info.field === 'location' ? 100 : 200}
          /></label
        >
        <button name="confirm" value="addOption">Dauerhaft hinzufügen</button>
      </form>
    </details>
    <form method="GET">
      <input type="hidden" name="field" value={info.field} />
      <label
        >{names[info.field]}<select
          name="prior"
          required
          value={info.prior}
          onchange={(e) => (reviewing = e.currentTarget.value === info.prior)}
          ><option value="">Bitte wählen</option>
          {#each info.choices as option (option)}<option>{option}</option>{/each}</select
        ></label
      ><button>Verwendung prüfen</button>
    </form>
    {#if reviewing && info.choices.includes(info.prior)}
      <article>
        <strong>{info.prior} · {info.rows.length} Fassungen</strong>
        <details>
          <summary>Verwendung anzeigen</summary>{#each info.rows as row (row.version)}<small
              >{row.name} · {row.place} · {row.draft ? 'Entwurf' : 'Profil'}</small
            >{/each}
        </details>
        <form method="POST" action="?/maintain">
          <input type="hidden" name="field" value={info.field} /><input
            type="hidden"
            name="stamp"
            value={info.stamp}
          /><input type="hidden" name="prior" value={info.prior} />
          <label
            >Änderung<select
              name="operation"
              bind:value={operation}
              onchange={() => (replacement = '')}
              ><option value="correct">Schreibweise korrigieren</option><option value="merge"
                >Zusammenführen</option
              ><option value="retire">Nicht mehr anbieten</option></select
            ></label
          >
          {#if operation === 'correct'}<label
              >Neue Schreibweise<input
                name="replacement"
                bind:value={replacement}
                required
                maxlength={info.field === 'location' ? 100 : 200}
              /></label
            >
          {:else if operation === 'merge'}<label
              >Zusammenführen mit<select name="replacement" bind:value={replacement} required
                ><option value="">Ziel wählen</option
                >{#each info.choices.filter((o) => o !== info.prior) as option (option)}<option
                    >{option}</option
                  >{/each}</select
              ></label
            >{/if}
          <ConfirmButton
            label="Liste ändern"
            value="maintain"
            action={operation === 'retire' ? 'Nicht mehr anbieten' : 'Für alle freigeben'}
            question={operation !== 'retire'
              ? names[info.field] +
                ' „' +
                info.prior +
                '“ durch „' +
                replacement.trim() +
                '“ ersetzen? ' +
                info.rows.length +
                (info.rows.length === 1 ? ' Fassung wird' : ' Fassungen werden') +
                ' sofort aktualisiert. Nur diese Angabe wird freigegeben. Entwürfe bleiben privat.'
              : '„' + info.prior + '“ nicht mehr anbieten? Bestehende Profile bleiben unverändert.'}
          />
        </form>
      </article>
    {/if}
    <h3>Bisherige Änderungen</h3>
    {#each info.log as log (log.id)}<a href={path + '?entity=' + log.id}
        >{log.prior} → {log.replacement ?? 'Stillgelegt'} · {new Date(
          log.created,
        ).toLocaleDateString('de-CH')}</a
      >{:else}<small>Noch keine Änderungen.</small>{/each}
  {:else}
    {#each info.log.filter((l) => l.id === entity) as log (log.id)}
      <a href={path + '?field=' + log.field}>Zurück zur Auswahlliste</a>
      <strong>{log.prior} → {log.replacement ?? 'Stillgelegt'}</strong>
      <p>Betroffene Fassungen zum Zeitpunkt der Änderung.</p>
      {#each log.affected as row (row.version)}<article>
          <b>{row.name} · {row.place}</b>
          <small
            >{row.draft ? 'Entwurf' : 'Profil'} · {row.applied ||
            (log.field === 'location' && log.replacement)
              ? 'Aktualisiert'
              : 'Zum Zeitpunkt der Änderung'}</small
          >
          <a href={routePrefix() + '/admin/katzen/' + row.id + '?optionsFrom=' + log.id}
            >Profil ansehen</a
          >
        </article>{:else}<p>Keine betroffenen Fassungen.</p>{/each}
    {/each}
  {/if}
{:else if info.tool === 'medien'}
  {#if selected}
    {@render uses(selected)}
    <p>
      Nur die ausgewählte Platzierung wird als Entwurf geändert. Andere Verwendungen bleiben
      erhalten.
    </p>
    <form method="POST" action="?/reuse">
      <input type="hidden" name="source" value={selected.version} /><input
        type="hidden"
        name="slot"
        value={selected.slot}
      />
      <EntryPicker
        label="Ziel ohne offenen Entwurf"
        name="target"
        choices={info.targets}
        onchoose={(value) => {
          target = value
          position = 0
        }}
      />
      <label
        >Platzierung<select name="position" bind:value={position}
          ><option value={0}>Hauptfoto</option
          >{#each placements.filter((p) => p.slot) as p (p.slot)}<option value={p.slot}
              >Galerie {p.slot}</option
            >{/each}</select
        ></label
      >
      {#if current}<b>Wird an diesem Ziel ersetzt</b>{@render uses(current)}{/if}
      <label
        >Neuer Alternativtext<textarea name="alt" required maxlength="300" value={selected.alt}
        ></textarea></label
      >
      <label class="consent"
        ><input type="checkbox" name="rights" required value="yes" />Ich habe die Bildrechte für
        dieses Ziel geprüft.</label
      >
      <ConfirmButton
        disabled={!target || current?.checksum === selected.checksum}
        label="Foto im Entwurf verwenden"
        value="reuse"
        question="Dieses Foto für die gewählte Platzierung übernehmen?"
      />
    </form>
  {:else}
    <p>
      Freigegebene Fotos aus Profilen, Geschichten und Aktionen. Private Anhänge bleiben getrennt.
    </p>
    <label
      >Foto suchen<input
        type="search"
        {@attach liveSearch((value) => {
          search = value
          limit = 12
        })}
      /></label
    >
    <small aria-live="polite"
      >{results.length === 1 ? '1 Eintrag' : results.length + ' Einträge'}</small
    >
    {#each results.slice(0, limit) as p (p.version + p.slot)}
      <a class="libraryItem" href={path + '?entity=' + p.version + '&slot=' + p.slot}
        ><img src={src(p)} width="80" height="80" loading="lazy" alt={p.alt} /><span
          >{p.title}<small>{kinds[p.kind]} · Verwendungen prüfen</small></span
        ></a
      >
    {/each}
    {#if results.length > limit}<button onclick={() => (limit += 12)}>Mehr Fotos</button>{/if}
  {/if}
{/if}

<style>
  ol {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
    list-style: none;
    padding: 0;
  }
  li {
    overflow-wrap: anywhere;
    font-weight: 700;
  }
  li img {
    aspect-ratio: 1;
    object-fit: cover;
  }
  article,
  form,
  label {
    display: grid;
    min-width: 0;
    gap: 0.7rem;
    overflow-wrap: anywhere;
  }
  article {
    border: 1px solid #ded7cd;
    border-radius: 16px;
    padding: 12px;
    background: white;
  }
  nav,
  .consent,
  .libraryItem {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  a {
    display: block;
    min-height: 44px;
    align-content: center;
    text-decoration: underline;
    font-weight: 800;
    overflow-wrap: anywhere;
  }
  [aria-current] {
    color: var(--kh-palette-rose);
  }
  input,
  select,
  textarea,
  button {
    min-width: 0;
    max-width: 100%;
    min-height: 44px;
    white-space: normal;
  }
  img {
    width: 100%;
    height: auto;
    border-radius: 12px;
  }
  .libraryItem img {
    width: 72px;
    height: 72px;
    object-fit: cover;
  }
  small {
    display: block;
    font-weight: 500;
  }
  input[type='checkbox'] {
    width: 24px;
    flex-shrink: 0;
  }
</style>
