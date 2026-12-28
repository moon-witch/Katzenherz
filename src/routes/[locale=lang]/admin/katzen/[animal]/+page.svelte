<script lang="ts">
  import CoatSuggestion from '$lib/components/kai/CoatSuggestion.svelte'
  let inspecting = $state(false)
  import { coatLabels } from '$lib/coat'
  import FormSection from '$lib/components/common/FormSection.svelte'
  import { sponsorshipAvailable } from '$lib/profile'
  function syncVisibility(event: Event) {
    const box = event.target as HTMLInputElement
    const other = box.form?.elements.namedItem(box.name === 'listed' ? 'available' : 'listed')
    if (!(other instanceof HTMLInputElement)) return
    const [listed, available] = box.name === 'listed' ? [box, other] : [other, box]
    available.checked = sponsorshipAvailable(listed.checked, available.checked)
  }
  import IdHint from '$lib/components/common/IdHint.svelte'
  import ConfirmButton from '$lib/components/common/ConfirmButton.svelte'
  import MediaRights from '$lib/components/editorial/MediaRights.svelte'
  import FieldTranslations from '$lib/components/editorial/FieldTranslations.svelte'
  import CatDetails from './CatDetails.svelte'
  import ProfilePicker from '$lib/components/editorial/ProfilePicker.svelte'
  let place = $state<HTMLInputElement>(),
    trait = $state<HTMLInputElement>()
  import EditorialReview from '$lib/components/editorial/EditorialReview.svelte'
  import { page } from '$app/state'
  import PreviewFrame from '$lib/components/editorial/PreviewFrame.svelte'
  import FinalReview from '$lib/components/editorial/FinalReview.svelte'
  import WritingHelp from '$lib/components/editorial/WritingHelp.svelte'
  import { fromAction } from 'svelte/attachments'
  import { enhance } from '$app/forms'
  import {
    mediaURL,
    extraPhotos,
    photoSlots,
    ready,
    profileIssues,
    placeholderIcon,
    localCopy,
  } from '$lib/profile'
  import Card from '$lib/components/public/Card.svelte'
  let { data, form } = $props()
  let p = $derived(data.content)
  const subject = $derived((data.prior?.name || 'Mitfutter-Katze') + ' · ' + data.prior?.location)
  let base = $derived(data.prefix + '/admin/katzen')
  let path = $derived(base + '/' + data.id)
  let name = $state('')
  let similar = $derived(
    data.roster.filter(
      (c) => c.id !== data.id && name.trim() && c.name.toLowerCase() === name.trim().toLowerCase(),
    ),
  )
  let busy = $state(false)
  let offline = $state(typeof navigator !== 'undefined' && !navigator.onLine)
  function submit() {
    busy = true
    return async ({ update }: { update: () => Promise<void> }) => {
      try {
        await update()
      } finally {
        busy = false
      }
    }
  }
</script>

<svelte:window onoffline={() => (offline = true)} ononline={() => (offline = false)} />
{#if !data.assistant && page.url.searchParams.has('vorschau')}<PreviewFrame version={data.version}
    ><Card
      detail
      preview
      locale={data.lang}
      cat={{ ...localCopy(p, data.lang), id: data.id, photo: data.asset, saved: false }}
    /></PreviewFrame
  >{:else if !data.assistant}
  {#key data.id}<CatDetails {data} />{/key}
{:else if data.deletion && data.prior}
  <section class="erasure" aria-label="Löschprüfung">
    <h2>{subject}</h2>
    {#if data.priorAsset}<img
        width="112"
        height="112"
        src={mediaURL(data.priorAsset, true, 480)}
        alt={data.prior.alt}
      />{/if}
    {#if data.deletion.reason}
      <strong>Löschung gesperrt</strong>
      <p>{data.deletion.reason}</p>
    {:else}
      <strong>Keine Patenschaften oder Zahlungsvorgänge vorhanden.</strong>
      <p>
        Alle Profilversionen, Übersetzungen, Profilfotos und Favoriten werden dauerhaft entfernt.
        Das lässt sich nicht rückgängig machen.
      </p>
      {#if data.version}<p>Auch dein gespeicherter Profilentwurf wird gelöscht.</p>{/if}
      <form method="POST" action="?/erase">
        <input type="hidden" name="animal" value={data.id} />
        <input type="hidden" name="revision" value={data.base} />
        <input type="hidden" name="draft" value={data.version ?? ''} />
        <ConfirmButton
          label="Profil endgültig löschen"
          question={subject + ' mit allen Versionen und Fotos unwiderruflich löschen?'}
          action="Ja, endgültig löschen"
          value="erase"
        />
      </form>
    {/if}
    {#if form && 'message' in form}<p role="alert">{form.message}</p>{/if}
    <a href={path}>Zurück zum Profil</a>
  </section>
{:else}
  {#if form?.message}<p role="alert">
      {form.message} <a href={path} data-sveltekit-reload>Neu laden</a>
    </p>{/if}
  {#if offline}<p role="status">Offline · Verbindung erforderlich</p>{/if}
  {#if data.restoredFrom}<p role="status">
      Wiederhergestellter Entwurf · Rechte und Sprachen erneut prüfen. Die bisherige
      Veröffentlichung bleibt bis zur Freigabe bestehen.
    </p>{/if}
  {#if data.step === 'edit'}
    <h1>
      {#if name || p.name}Profil von <em>{name || p.name}</em>{:else}Neue Katze{/if}
    </h1>
    <form
      action="?/save"
      method="POST"
      enctype="multipart/form-data"
      {@attach fromAction(enhance, () => submit)}
    >
      <input type="hidden" name="id" value={data.id} />
      <input type="hidden" name="version" value={data.version ?? ''} />
      <input type="hidden" name="base" value={data.base ?? ''} />
      <div class="paper edit-sections">
        {#if similar.length}<aside role="status">
            Bitte Identität prüfen. Diesen Namen gibt es bereits.
            {#each similar as c (c.id)}<div>
                {c.name} · {c.location}<IdHint value={c.id} label="Katze" />
              </div>{/each}
          </aside>{/if}
        <FormSection title="Steckbrief">
          <label
            >Name<input
              name="name"
              maxlength="80"
              value={p.name}
              oninput={(e) => (name = e.currentTarget.value)}
            /></label
          >
          <label hidden
            >Standort<input
              hidden
              data-choice
              bind:this={place}
              name="location"
              required
              maxlength="100"
              value={p.location}
            /></label
          >
          {#if place}<ProfilePicker field={place} />{/if}
          <label
            >Geschlecht<select name="sex" value={p.sex}
              ><option value="unknown">Unbekannt</option><option value="w">Katze</option><option
                value="m">Kater</option
              ></select
            ></label
          >
          <label
            >Fellfarbe<select name="coat" value={p.coat ?? ''}>
              <option value=""
                >Automatisch{p.detectedCoat
                  ? ' (' + coatLabels['de-CH'][p.detectedCoat] + ')'
                  : ''}</option
              >
              {#each Object.entries(coatLabels['de-CH']) as [value, label] (value)}<option {value}
                  >{label}</option
                >{/each}
            </select></label
          >
          <label>Geburtstag, falls bekannt<input name="birth" type="date" value={p.birth} /></label>
          <label><input name="colony" type="checkbox" checked={p.colony} /> Mitfutter-Katze</label>
          <label><input name="care" type="checkbox" checked={p.care} /> Besondere Pflege</label>
        </FormSection><FormSection title="Profiltext">
          <label
            >Überschrift vor dem Namen<input
              name="headline"
              maxlength="55"
              value={p.headline ?? ''}
            /></label
          >
          <label
            >Betreuung vor Ort<input
              name="caregiver"
              maxlength="60"
              value={p.caregiver ?? ''}
            /></label
          >
          <label hidden
            >Persönlichkeit<input
              hidden
              data-choice
              bind:this={trait}
              name="personality"
              maxlength="200"
              value={p.personality}
            /></label
          >
          {#if trait}<ProfilePicker field={trait} />{/if}
          <label
            >Geschichte auf Deutsch<textarea rows="6" name="story" maxlength="8000" value={p.story}
            ></textarea></label
          ><WritingHelp
            section="profile"
            task={data.id}
            language="de"
            version={data.version ?? ''}
            enabled={data.canSuggest}
          />
        </FormSection><FormSection title="Fotos und Bildtexte">
          <input type="hidden" name="photoOrder" value={photoSlots.join(',')} />
          <img
            src={data.asset ? mediaURL(data.asset, true) : placeholderIcon}
            alt={p.placeholder ? 'KatzenHerz' : p.alt}
          />
          <label
            >{data.asset && !p.placeholder ? 'Foto 1 ersetzen' : 'Titelbild hinzufügen'} · JPEG, PNG oder
            WebP bis 8 MiB<input
              name="photo"
              data-src={data.asset && !p.placeholder ? mediaURL(data.asset, true, 480) : undefined}
              type="file"
              accept="image/jpeg,image/png,image/webp"
            /></label
          >
          <label>Alternativtext<input name="alt" value={p.alt} maxlength="300" /></label>
          <details>
            <summary>Weitere Fotos · optional</summary>
            <p>
              Bis zu {1 + extraPhotos.length} Fotos insgesamt. Bei grossen Bildern einzeln speichern.
              Rechte für alle Fotos bestätigen.
            </p>
            {#each extraPhotos.map((index) => p.gallery?.[index]) as shot, i (i)}
              {#if shot}<img src={mediaURL(shot.asset, true, 480)} alt={shot.alt} /><label
                  ><input type="checkbox" name={'remove' + i} /> Foto {i + 2} entfernen</label
                >{/if}
              <label
                >Foto {i + 2}<input
                  type="file"
                  name={'extra' + i}
                  data-src={shot ? mediaURL(shot.asset, true, 480) : undefined}
                  accept="image/jpeg,image/png,image/webp"
                /></label
              >
              <label
                >Alternativtext · Foto {i + 2}<input
                  maxlength="300"
                  name={'description' + i}
                  value={shot?.alt ?? ''}
                /></label
              >
            {/each}
          </details>
          <label
            >Bildunterschrift (optional)<input
              name="caption"
              value={p.caption}
              maxlength="180"
            /></label
          >
        </FormSection><FormSection title="Sichtbarkeit und Freigabe">
          <MediaRights
            photo={(!!data.asset && !p.placeholder) || !!p.gallery?.length}
            confirmed={p.rights}
          />
          <label
            ><input type="checkbox" name="listed" onchange={syncVisibility} checked={p.listed} /> Öffentlich
            sichtbar</label
          >
          <label
            ><input
              type="checkbox"
              name="available"
              onchange={syncVisibility}
              checked={p.available}
            /> Patenschaft möglich</label
          >
        </FormSection><FieldTranslations
          >{#snippet fields(lang)}
            <label
              >Kurzzeile<input
                {lang}
                name={lang + '-headline'}
                maxlength="55"
                value={p.translations?.[lang]?.headline ?? ''}
              /></label
            >

            <label
              >Geschichte<textarea
                {lang}
                rows="4"
                name={lang + '-story'}
                maxlength="8000"
                value={p.translations?.[lang]?.story ?? ''}
              ></textarea></label
            >
            <label
              >Alternativtext<input
                {lang}
                name={lang + '-alt'}
                maxlength="300"
                value={p.translations?.[lang]?.alt ?? ''}
              /></label
            >
            <label
              >Persönlichkeit<input
                {lang}
                name={lang + '-personality'}
                maxlength="200"
                value={p.translations?.[lang]?.personality ?? ''}
              /></label
            >
            <label
              >Bildunterschrift<input
                {lang}
                name={lang + '-caption'}
                maxlength="180"
                value={p.translations?.[lang]?.caption ?? ''}
              /></label
            >
            <details>
              <summary>Bildtexte für weitere Fotos</summary>{#each extraPhotos as i (i)}
                <label
                  >Alternativtext · Foto {i + 2}<input
                    {lang}
                    name={lang + '-description' + i}
                    maxlength="300"
                    value={p.gallery?.[i]?.translations?.[lang] ?? ''}
                  /></label
                >
              {/each}
            </details>{/snippet}</FieldTranslations
        >
        <button disabled={busy || offline}
          >{busy ? 'Wird gespeichert …' : 'Entwurf speichern und prüfen'}</button
        >
      </div>
    </form>
    <div class="languages">
      <a class="back-link" href={base}>Unsere Katzen</a>
      {#if data.base}<a href={data.prefix + '/admin/verlauf?entity=' + data.id}>Versionsverlauf →</a
        >{/if}
    </div>
  {:else}
    {#if data.step === 'review'}<h1>Prüfung</h1>
      {#if data.changes}<p>
          {data.changes.changed.length} geänderte Felder · {data.changes.audience === 'withdrawn'
            ? 'Ausblenden'
            : 'Öffentliches Profil'}
        </p>{/if}{/if}
    <section class="paper">
      {#if data.step === 'review'}
        <h2>{p.name || 'Mitfutter-Katze'} · {p.location}</h2>
        <p>
          {p.listed ? 'Öffentlich sichtbar' : 'Profil ausblenden'} · {p.available
            ? 'Patenschaft möglich'
            : 'Patenschaft geschlossen'}
        </p>
        {#if !data.offerCoat || !ready(p)}<p>
            Fellfarbe · {#if p.coat}{coatLabels['de-CH'][
                p.coat
              ]}{:else if p.detectedCoat}{coatLabels['de-CH'][p.detectedCoat]} (Vorschlag bitte prüfen){:else}Nicht
              erkannt. Du kannst sie im Profil auswählen.{/if}
          </p>{/if}
        <div class="shots">
          <img
            src={data.asset ? mediaURL(data.asset, true) : placeholderIcon}
            alt={p.placeholder ? 'KatzenHerz' : p.alt}
          />
          {#each p.gallery ?? [] as shot (shot.asset)}<figure>
              <img src={mediaURL(shot.asset, true, 480)} alt={shot.alt} />
              <figcaption>{shot.alt}</figcaption>
            </figure>{/each}
        </div>
        {#if p.placeholder}<p>
            Kein Titelbild hochgeladen. Das KatzenHerz-Symbol erscheint als Platzhalter.
          </p>
        {:else if data.asset}<small
            >{data.priorAsset !== data.asset ? 'Neues Titelbild' : 'Titelbild beibehalten'} · {p.rights
              ? 'Rechte bestätigt'
              : 'Rechte offen'}</small
          >{/if}
        {#if !ready(p)}
          <div class="missing" role="alert">
            <strong>Entwurf gespeichert. Für die Freigabe fehlt noch</strong>
            <ul>
              {#each profileIssues(p) as issue (issue)}<li>{issue}</li>{/each}
            </ul>
          </div>
        {/if}
        <a href={path}>Profil bearbeiten</a>
        {#if ready(p)}
          <form method="POST" action="?/review" {@attach fromAction(enhance, () => submit)}>
            <input type="hidden" name="version" value={data.version} />
            {#if data.offerCoat && data.version}
              {#key data.version}<CoatSuggestion
                  version={data.version}
                  count={1 + (p.gallery?.length ?? 0)}
                  local={p.detectedCoat}
                  initial={data.review?.coat}
                  approved={!!data.approval}
                  bind:pending={inspecting}
                />{/key}
            {/if}
            <EditorialReview
              kind="profile"
              media={!p.placeholder || !!p.gallery?.length}
              content={p}
              prior={data.prior}
              audience={p.listed ? 'public' : 'withdrawn'}
            />
            <button disabled={busy || offline || inspecting}>Zur Freigabe</button>
          </form>
        {:else}
          <EditorialReview kind="profile" content={p} prior={data.prior} readonly />
        {/if}
      {:else}
        <a href={path + '?step=review'}>Zurück zur Prüfung</a>
        {#if data.review?.coat}<p>
            Fellfarbe · {data.review.coat === 'unclassified'
              ? 'Ohne Farbzuordnung'
              : coatLabels['de-CH'][data.review.coat]}
          </p>{/if}
        <FinalReview
          heading="Profil freigeben?"
          subject={(p.name || 'Mitfutter-Katze') + ' · ' + p.location}
          placement={p.listed
            ? 'Öffentlich · Profil und Galerie'
            : 'Profil ausblenden · Bestehende Patenschaften bleiben erhalten'}
          ><form method="POST" action="?/publish" {@attach fromAction(enhance, () => submit)}>
            <input type="hidden" name="version" value={data.version} />
            <input type="hidden" name="approval" value={data.approval} />
            <button name="confirm" value="publish" disabled={busy || offline}
              >{busy ? 'Wird veröffentlicht …' : 'Profil freigeben'}</button
            >
          </form></FinalReview
        >
      {/if}
    </section>
  {/if}
{/if}

<style>
  .missing {
    padding: 14px;
    background: var(--kh-palette-petal);
    border-radius: 14px;
    margin: 12px 0;
  }
  .missing ul {
    margin: 6px 0 0;
    padding-left: 1.2em;
  }
  .erasure {
    display: grid;
    gap: 14px;
    overflow-wrap: anywhere;
  }
  .erasure :is(h2, p) {
    margin: 0;
  }
  .erasure img {
    max-width: 144px;
    height: 112px;
    object-fit: cover;
    border-radius: 16px;
  }

  label[hidden],
  input[hidden] {
    display: none;
  }
  .shots {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .shots figure {
    margin: 0;
  }
  .shots img {
    width: 76px;
    height: 76px;
    object-fit: cover;
    border-radius: 12px;
  }
  .shots figcaption {
    display: none;
  }
  aside[role='status'] {
    background: var(--kh-palette-cream);
    border-radius: 14px;
    padding: 12px;
    font-size: var(--kh-size-label);
  }
  aside[role='status'] div {
    font-weight: 750;
    margin-top: 3px;
  }
  section {
    display: grid;
    gap: 1rem;
    margin: 1.5rem 0;
    max-width: 750px;
    width: 100%;
    min-width: 0;
  }
  label {
    display: block;
    font-weight: 800;
    min-width: 0;
  }
  input[type='checkbox'] {
    width: 22px;
    height: 22px;
    vertical-align: middle;
    accent-color: var(--kh-palette-rose);
  }
  label:has(input[type='checkbox']) {
    min-height: 44px;
    display: flex;
    align-items: center;
    gap: 10px;
  }
  textarea {
    display: block;
    width: 100%;
    font: inherit;
    color: inherit;
    border: 1px solid var(--kh-palette-fern);
    border-radius: 14px;
    padding: 12px;
  }
  img {
    max-width: 100%;
    width: 100%;
    max-height: 440px;
    object-fit: contain;
  }
  p {
    margin: 0;
  }

  a {
    color: var(--kh-palette-rose);
  }
  .languages {
    display: flex;
    gap: 20px;
    margin-block: 1rem;
  }
  @media (max-width: 760px) {
    section {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
