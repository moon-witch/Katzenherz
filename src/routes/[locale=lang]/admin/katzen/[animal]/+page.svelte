<script lang="ts">
  import { page } from '$app/state'
  import PreviewFrame from '$lib/PreviewFrame.svelte'
  import FinalReview from '$lib/FinalReview.svelte'
  import WritingHelp from '$lib/WritingHelp.svelte'
  import { fromAction } from 'svelte/attachments'
  import { enhance } from '$app/forms'
  import { locales } from '$lib/i18n'
  import { mediaURL, extraPhotos, ready, alternatives, decision, localCopy } from '$lib/profile'
  import Card from '$lib/Card.svelte'
  let { data, form } = $props()
  let p = $derived(data.content)
  let livePhoto = $derived(data.roster.find((c) => c.id === data.id)?.photo)
  let base = $derived('/' + data.locale + '/admin/katzen')
  let path = $derived(base + '/' + data.id)
  let name = $state('')
  let similar = $derived(
    data.roster.filter(
      (c) => c.id !== data.id && name.trim() && c.name.toLowerCase() === name.trim().toLowerCase(),
    ),
  )
  function display(value: unknown): string {
    if (value === true) return 'Ja'
    if (value === false) return 'Nein'
    if (!value && value !== 0) return '–'
    if (typeof value === 'object')
      return Object.entries(value)
        .map(([field, v]) => (fieldNames[field] ?? field) + ' · ' + display(v))
        .join('\n')
    return String(value)
  }
  let busy = $state(false)
  let offline = $state(typeof navigator !== 'undefined' && !navigator.onLine)
  let changed = $derived(
    [...new Set([...Object.keys(p), ...Object.keys(data.prior ?? {})])].filter(
      (k) =>
        !data.prior ||
        JSON.stringify(data.prior[k as keyof typeof p]) !== JSON.stringify(p[k as keyof typeof p]),
    ),
  )
  import { revisionFields as fieldNames } from '$lib/revisionFields'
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
    >{#if data.asset}<Card
        detail
        preview
        locale={data.lang}
        cat={{ ...localCopy(p, data.lang), id: data.id, photo: data.asset, saved: false }}
      />{:else}<h1>{p.name}</h1>
      <p>{p.story}</p>
      <small>Foto fehlt</small>{/if}</PreviewFrame
  >{:else if !data.assistant}<h1>{p.name || 'Profil'} · {p.location}</h1>
  <div class="record">
    {#if !data.version && livePhoto}<img src={mediaURL(livePhoto)} alt={p.alt} />
    {:else if data.asset}<img src={mediaURL(data.asset, true)} alt={p.alt} />{:else}<p>
        Kein Foto hinterlegt
      </p>{/if}
    <div>
      <b>{data.version ? 'Entwurf' : p.listed ? 'Öffentlich' : 'Ausgeblendet'}</b>
      <p>{p.available ? 'Patenschaft möglich' : 'Keine neue Patenschaft'}</p>
      <p>{p.story}</p>
      <a href={'/' + data.locale + '/admin/verlauf?entity=' + data.id}>Versionsverlauf</a>
    </div>
  </div>{:else}
  <a href={base}>← Unsere Katzen</a>
  {#if form?.message}<p role="alert">
      {form.message} <a href={path} data-sveltekit-reload>Neu laden</a>
    </p>{/if}
  {#if offline}<p role="status">Offline · Verbindung erforderlich</p>{/if}
  {#if data.restoredFrom}<p role="status">
      Entwurf aus Version {data.restoredFrom.slice(-8)} · Rechte und Sprachen erneut prüfen. Die bisherige
      Veröffentlichung bleibt bis zur Freigabe bestehen.
    </p>{/if}
  {#if data.step === 'edit'}
    <h1>Profil von <em>{p.name || 'neuer Katze'}</em></h1>
    <p>Öffentliche Profilseite · Manuelle Eingabe</p>
    {#if data.base}<a href={'/' + data.locale + '/admin/verlauf?entity=' + data.id}
        >Versionsverlauf →</a
      >{/if}
    <form
      action="?/save"
      method="POST"
      enctype="multipart/form-data"
      {@attach fromAction(enhance, () => submit)}
    >
      <input type="hidden" name="id" value={data.id} />
      <input type="hidden" name="version" value={data.version ?? ''} />
      <input type="hidden" name="base" value={data.base ?? ''} />
      <div class="columns">
        <section class="paper">
          <label
            >Name<input
              name="name"
              maxlength="80"
              value={p.name}
              oninput={(e) => (name = e.currentTarget.value)}
            /></label
          >
          {#if similar.length}<aside role="status">
              Bitte Identität prüfen. Gleicher Name im Bestand
              {#each similar as c (c.id)}<p>{c.name} · {c.location} · {c.id.slice(-8)}</p>{/each}
            </aside>{/if}
          <label
            >Standort<input name="location" required maxlength="100" value={p.location} /></label
          >
          <label
            >Geschlecht<select name="sex" value={p.sex}
              ><option value="unknown">Unbekannt</option><option value="w">Katze</option><option
                value="m">Kater</option
              ></select
            ></label
          >
          <label>Geburtstag, falls bekannt<input name="birth" type="date" value={p.birth} /></label>
          <label><input name="colony" type="checkbox" checked={p.colony} /> Mitfutter-Katze</label>
          <label><input name="care" type="checkbox" checked={p.care} /> Besondere Pflege</label>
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
          <label
            >Persönlichkeit<input name="personality" maxlength="200" value={p.personality} /></label
          >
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

          <strong>Übersetzungen</strong>
          <small
            >Für die deutsche Fassung mit Hinweis alle Felder der jeweiligen Sprache leer lassen.
            Eigene Fassungen benötigen Geschichte und Alternativtext.</small
          >
          {#each alternatives as lang (lang)}
            <details class="translation">
              <summary>Fassung {lang}</summary>
              <label
                >Kurzzeile<input
                  {lang}
                  name={lang + '-headline'}
                  maxlength="55"
                  value={p.translations?.[lang]?.headline ?? ''}
                /></label
              >
              {#each extraPhotos as i (i)}
                <label
                  >Alternativtext · Foto {i + 2}<input
                    {lang}
                    name={lang + '-description' + i}
                    maxlength="300"
                    value={p.gallery?.[i]?.translations?.[lang] ?? ''}
                  /></label
                >
              {/each}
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
            </details>
          {/each}
        </section>
        <section class="paper">
          {#if data.asset}<img src={mediaURL(data.asset, true)} alt={p.alt} />{/if}
          <label
            >Foto · JPEG, PNG oder WebP bis 8 MiB<input
              name="photo"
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
          <label
            >Startseite und Galerie · Reihenfolge<input
              type="number"
              min="0"
              max="99"
              name="featured"
              value={p.featured ?? 0}
            /></label
          >
          <small
            >0 für keine Auswahl. Die ersten drei offenen Profile erscheinen nach aufsteigender
            Nummer.</small
          >
          <label
            ><input type="checkbox" name="rights" /> Ich darf dieses Foto veröffentlichen.</label
          >
          <label
            ><input type="checkbox" name="listed" checked={p.listed} /> Öffentlich sichtbar</label
          >
          <label
            ><input type="checkbox" name="available" checked={p.available} /> Patenschaft möglich</label
          >
          <button disabled={busy || offline}
            >{busy ? 'Wird gespeichert …' : 'Entwurf speichern und prüfen'}</button
          >
        </section>
      </div>
    </form>
  {:else}
    <h1>{data.step === 'review' ? 'Prüfung' : 'Vorschau & Zusammenfassung'}</h1>
    {#if data.step === 'preview' && data.asset}
      <div class="languages">
        {#each locales as lang (lang)}<a
            aria-current={lang === data.lang ? 'page' : undefined}
            href={path + '?step=preview&lang=' + lang}>{lang}</a
          >{/each}
      </div>
      <Card
        detail
        preview
        locale={data.lang}
        cat={{ ...localCopy(p, data.lang), id: data.id, photo: data.asset, saved: false }}
      />
    {/if}
    <section class="paper">
      <h2>{p.name || 'Mitfutter-Katze'} · {p.location}</h2>
      <small>Profil {data.id} · Manuelle Eingabe · {data.base ? 'Änderung' : 'Neues Profil'}</small>
      <p>
        {p.listed ? 'Öffentlich sichtbar' : 'Profil ausblenden'} · Keine Benachrichtigungen (0 E-Mails)
      </p>
      <p>
        {p.available ? 'Patenschaft möglich' : 'Patenschaft geschlossen'} · {p.available &&
        p.listed &&
        p.featured
          ? 'Startseite und Galerie, Rang ' + p.featured
          : 'Keine Hervorhebung'}
      </p>
      {#if data.prior}<p>
          Änderungen · {changed.map((k) => fieldNames[k]).join(', ') || 'Text unverändert'}
        </p>
        {#if changed.length}<details>
            <summary>Vorher und nachher vergleichen</summary>
            {#each changed as field (field)}
              <h3>{fieldNames[field] ?? field}</h3>
              <p class="story">Bisher · {display(data.prior[field as keyof typeof p])}</p>
              <p class="story">Entwurf · {display(p[field as keyof typeof p])}</p>
            {/each}
          </details>{/if}
      {/if}
      {#if data.step === 'review'}
        {#if data.asset}<img src={mediaURL(data.asset, true)} alt={p.alt} />{/if}
        {#each p.gallery ?? [] as shot (shot.asset)}<figure>
            <img src={mediaURL(shot.asset, true, 480)} alt={shot.alt} />
            <figcaption>{shot.alt}</figcaption>
          </figure>{/each}
        <p>
          {p.sex === 'w' ? 'Katze' : p.sex === 'm' ? 'Kater' : 'Geschlecht unbekannt'} · {p.birth ||
            'Alter unbekannt'}
          {p.colony ? ' · Mitfutter-Katze' : ''}
          {p.care ? ' · Besondere Pflege' : ''}
        </p>
        <strong>{p.headline ?? ''} {p.name} · {p.caregiver ?? ''}</strong>
        <p>{p.personality}</p>
        <p class="story">{p.story}</p>
      {/if}
      <p>
        Foto {data.priorAsset !== data.asset ? 'neu' : 'beibehalten'} · {p.rights
          ? 'Rechte bestätigt'
          : 'Rechte offen'}<br />Alternativtext · {p.alt || 'Fehlt'}<br />Bildunterschrift · {p.caption ||
          'Keine'}
      </p>
      {#if data.step === 'review'}
        <a href={path}>Profil bearbeiten</a>
        {#if data.asset && ready(p)}
          <form method="POST" action="?/review" {@attach fromAction(enhance, () => submit)}>
            <input type="hidden" name="version" value={data.version} />
            <label
              ><input type="checkbox" required name="target" value="confirmed" /> Tier und Standort geprüft</label
            >
            <label
              ><input type="checkbox" required name="source" value="manual" /> Manuelle Quelle geprüft</label
            >
            <label
              ><input type="checkbox" required name="changes" value="checked" /> Änderungen geprüft</label
            >
            <label
              ><input type="checkbox" required name="media" value="checked" /> Foto, Rechte und Bildtexte
              geprüft</label
            >
            <label
              ><input
                type="checkbox"
                required
                name="audience"
                value={p.listed ? 'public' : 'withdrawn'}
              />
              {p.listed ? 'Öffentliche Sichtbarkeit' : 'Rückzug'} bestätigt</label
            >
            <strong>Sprachfassungen</strong>
            {#each locales as lang (lang)}
              {#if lang !== 'de' && p.translations?.[lang]}
                <div {lang} class="story">
                  <strong>{lang} · {p.translations[lang]?.personality}</strong>
                  <p>{p.translations[lang]?.headline}</p>
                  <p>{p.translations[lang]?.story}</p>
                  {#each p.gallery ?? [] as shot, i (shot.asset)}{#if shot.translations?.[lang]}<p>
                        Foto {i + 2} · {shot.translations[lang]}
                      </p>{/if}{/each}
                  <p>{p.translations[lang]?.alt}</p>
                  <p>{p.translations[lang]?.caption}</p>
                </div>
              {/if}
              <label
                ><input required name={lang} type="checkbox" value={decision(p, lang)} />
                {lang} · {lang === 'de'
                  ? 'Deutschen Text freigeben'
                  : decision(p, lang) === 'approved'
                    ? 'Übersetzung und Bildtexte freigeben'
                    : 'Deutsche Fassung mit Hinweis verwenden'}</label
              >
            {/each}
            <button disabled={busy || offline}>Zur Vorschau</button>
          </form>
        {:else}<p role="alert">
            Bitte Name oder Mitfutter-Katze, Geschichte, Foto, Rechte und Alternativtext ergänzen.
            Jede Übersetzung benötigt Geschichte und Alternativtext. Ausgeblendete Profile können
            keine Patenschaften anbieten.
          </p>{/if}
      {:else}
        <p>
          {#each locales as lang (lang)}{lang} · {decision(p, lang) === 'approved'
              ? 'Geprüft'
              : 'Deutsch mit Hinweis'}<br />{/each}
        </p>
        <a href={path + '?step=review'}>Zurück zur Prüfung</a>
        <FinalReview
          subject={p.name || 'Mitfutter-Katze'}
          placement={p.listed
            ? 'Öffentlich · Profil und Galerie' + (p.featured && p.available ? ' · Startseite' : '')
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
  details.translation[open] {
    position: static;
    box-shadow: none;
    padding: 0;
  }
  details.translation label {
    margin-bottom: 10px;
  }
  .columns {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 2rem;
    align-items: start;
  }
  section {
    display: grid;
    gap: 1rem;
    margin: 1.5rem auto;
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
  .story {
    white-space: pre-wrap;
  }
  a {
    color: var(--kh-palette-rose);
  }
  .languages {
    display: flex;
    gap: 20px;
    margin-block: 1rem;
  }
  .languages a[aria-current] {
    text-decoration: underline;
  }
  @media (max-width: 760px) {
    .columns {
      display: block;
    }
    section {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
