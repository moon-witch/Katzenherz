<script lang="ts">
  import { locales } from '$lib/i18n'
  import { alternatives } from '$lib/profile'
  import Update from '$lib/Update.svelte'
  let { data, form } = $props()
  let d = $derived(data.draft),
    p = $derived(d?.content)
  let base = $derived('/' + data.locale + '/admin/entwuerfe')
  let path = $derived(base + '/' + d?.id)
  let busy = $state(false),
    offline = $state(typeof navigator !== 'undefined' && !navigator.onLine)
</script>

<svelte:window onoffline={() => (offline = true)} ononline={() => (offline = false)} />
<div class="finance">
  <a href={base}>← Private Neuigkeiten</a>
  <h1>
    {data.step === 'edit'
      ? 'Neue Nachricht'
      : data.step === 'review'
        ? 'Prüfung'
        : data.step === 'preview'
          ? 'Vorschau & Zusammenfassung'
          : 'Veröffentlicht'}
  </h1>
  <p>
    {data.cat.name ?? 'Mitfutter-Katze'} · {data.cat.location} · {data.animal.slice(-8)} · Manuelle Eingabe
  </p>
  {#if form?.message}<p role="alert">
      {form.message}
      {#if d}<a href={path + '?step=review'}>Zur Prüfung</a>{/if}
    </p>{/if}
  {#if data.step === 'edit'}
    <form action="?/save" method="POST" class="paper" enctype="multipart/form-data">
      <input type="hidden" name="animal" value={data.animal} />
      <input type="hidden" name="id" value={d?.id ?? data.newId} />
      <input type="hidden" name="version" value={d?.version ?? ''} />
      <label
        >Empfänger<select name="recipient" value={d?.recipient ?? 'shared'}>
          <option value="shared">Gemeinsame Neuigkeit für Paten</option>
          {#each data.sponsors as person (person.id)}<option value={person.id}
              >Nur für {person.email}</option
            >{/each}
        </select></label
      >
      <label
        >Deutscher Text<textarea
          name="story"
          required
          rows="6"
          maxlength="8000"
          value={p?.story ?? ''}
        ></textarea></label
      >
      {#if d?.image}<img src={'/api/updates/' + d.id + '?preview=1'} alt={p?.alt ?? ''} />{/if}
      <label
        >Foto oder Video bis 8 MiB · MP4 oder WebM bis 60 Sekunden<input
          type="file"
          name="photo"
          accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
        /></label
      >
      <label
        >Text zum Video und Untertitel (Deutsch) · Pro Zeile eine Zeitmarke ab 00:00
        <textarea
          name="transcript"
          rows="4"
          maxlength="8000"
          placeholder="00:00 Elio sitzt am Fenster."
          value={p?.transcript ?? ''}
        ></textarea></label
      >
      <label>Alternativtext<input name="alt" value={p?.alt ?? ''} /></label>
      <label>Bildunterschrift<input name="caption" value={p?.caption ?? ''} /></label>
      <label class="choice"
        ><input name="rights" type="checkbox" />Nutzungsrechte für das Medium bestätigt</label
      >
      {#each alternatives as lang (lang)}
        <details>
          <summary>Fassung {lang}</summary>
          <label
            >Nachricht<textarea
              name={lang + '-story'}
              rows="4"
              value={p?.translations[lang]?.story ?? ''}
            ></textarea></label
          >
          <label
            >Alternativtext<input
              name={lang + '-alt'}
              value={p?.translations[lang]?.alt ?? ''}
            /></label
          >
          <label
            >Bildunterschrift<input
              name={lang + '-caption'}
              value={p?.translations[lang]?.caption ?? ''}
            /></label
          >
        </details>
      {/each}
      <button disabled={offline}>Entwurf speichern und prüfen</button>
    </form>
  {:else if d && p}
    <p>
      <strong
        >{d.recipient
          ? 'Persönlich · ' +
            (data.sponsors.find((s) => s.id === d?.recipient)?.email ??
              'Empfänger nicht mehr aktiv')
          : 'Nur für Paten dieser Katze'}</strong
      >
    </p>
    {#if data.step === 'review'}
      {#if d.video && !d.duration}<p role="status">
          {d.rejected
            ? 'Video konnte nicht verarbeitet werden. Bitte ersetzen.'
            : 'Video wird verarbeitet.'}
        </p>
        <a href={path + '?step=review'}>Status aktualisieren</a>{/if}
      <Update post={d} locale="de" preview />
      <p>
        {d.image || d.video
          ? 'Alternativtext · ' + p.alt + ' · ' + (p.rights ? 'Rechte bestätigt' : 'Rechte fehlen')
          : 'Ohne Foto'}
      </p>
      <a href={path}>Bearbeiten</a>
      <form action="?/review" method="POST" class="paper">
        <input type="hidden" name="version" value={d.version} />
        <label class="choice"
          ><input type="checkbox" required name="target" value="yes" />Katze und Ort geprüft</label
        >
        <label class="choice"
          ><input type="checkbox" required name="source" value="yes" />Manuelle Quelle bestätigt</label
        >
        <label class="choice"
          ><input type="checkbox" required name="changes" value="yes" />Neue Nachricht geprüft</label
        >
        <label class="choice"
          ><input type="checkbox" required name="media" value="yes" />Medien, Rechte und Bildtexte
          geprüft</label
        >
        <label class="choice"
          ><input
            type="checkbox"
            required
            name="audience"
            value={d.recipient ?? 'shared'}
          />Empfängerkreis bestätigt</label
        >
        {#each locales as lang (lang)}
          {#if lang !== 'de' && p.translations[lang]}<p {lang}>
              {p.translations[lang]?.story} · {p.translations[lang]?.alt} · {p.translations[lang]
                ?.caption}
            </p>{/if}
          <label class="choice"
            ><input
              required
              type="checkbox"
              name={lang}
              value={lang === 'de' || p.translations[lang] ? 'approved' : 'fallback'}
            />{lang} · {lang === 'de' || p.translations[lang]
              ? 'Fassung geprüft'
              : 'Deutsch mit Hinweis verwenden'}</label
          >
        {/each}
        <button disabled={offline || (d.video && !d.duration)}>Zur Vorschau</button>
      </form>
    {:else}
      {#each locales as lang (lang)}<a class="language" href={path + '?step=preview&lang=' + lang}
          >{lang}</a
        >{/each}
      <Update post={d} locale={data.lang} preview />
      <p>
        Neue private Nachricht · {d.image
          ? '1 Foto'
          : d.video
            ? '1 Video · Deutsche Untertitel'
            : 'Ohne Medien'} · 4 Sprachentscheidungen
      </p>
      <p>
        {d.review?.snapshot.readers.length}
        {d.review?.snapshot.readers.length === 1 ? 'aktiver Empfänger' : 'aktive Empfänger'} · {d
          .review?.snapshot.emails.length}
        {d.review?.snapshot.emails.length === 1 ? 'E-Mail' : 'E-Mails'}
        nach Einstellungen
      </p>
      {#if data.step === 'preview'}
        <a href={path + '?step=review'}>Zurück zur Prüfung</a>
        <form method="POST" action="?/publish" onsubmit={() => (busy = true)}>
          <input type="hidden" name="version" value={d.version} />
          <input type="hidden" name="approval" value={d.approval} />
          <input type="hidden" name="confirm" value="publish" />
          <button disabled={busy || offline}>Jetzt veröffentlichen</button>
        </form>
      {:else}
        {#each data.delivery as item (item.state)}<p>{item.state} · {item.total}</p>{/each}
      {/if}
    {/if}
  {/if}
</div>

<style>
  details[open] {
    position: static;
    padding: 0;
    box-shadow: none;
  }
  textarea {
    width: 100%;
    display: block;
    border-radius: 12px;
    padding: 12px;
    font: inherit;
    color: inherit;
  }
  img {
    max-width: 100%;
  }
  .language {
    padding: 10px;
  }
</style>
