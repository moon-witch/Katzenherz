<script lang="ts">
  import { page } from '$app/state'
  import PreviewFrame from '$lib/PreviewFrame.svelte'
  import FinalReview from '$lib/FinalReview.svelte'
  import { copyFor } from '$lib/updates'
  import { locales } from '$lib/i18n'
  import { alternatives } from '$lib/profile'
  import Memorial from '$lib/Memorial.svelte'
  let { data, form } = $props()
  let path = $derived('/' + data.locale + '/admin/gedenken/' + data.id),
    d = $derived(data.draft),
    p = $derived(d?.content)
  let offline = $state(false),
    busy = $state(false)
</script>

<svelte:window onoffline={() => (offline = true)} ononline={() => (offline = false)} />
{#if !data.assistant && page.url.searchParams.has('vorschau')}<PreviewFrame version={d?.version}
    >{#if d && p}<Memorial
        id={data.id}
        name={data.cat.name}
        locale={data.lang}
        copy={copyFor(p, data.lang)}
        image={!!d.photo}
        preview
      />{/if}</PreviewFrame
  >{:else if !data.assistant}<h1>Gedenkseite · {data.cat.name} · {data.cat.location}</h1>
  <p>{p?.story ?? 'Noch kein Entwurf'}</p>{:else}
  <a href={path}>← Privater Fall</a>
  <h1>
    {data.step === 'edit'
      ? 'Gedenkseite'
      : data.step === 'review'
        ? 'Prüfung'
        : 'Vorschau & Zusammenfassung'}
  </h1>
  <p>
    {data.cat.name || 'Mitfutter-Katze'} · {data.cat.location} · {data.id.slice(-8)} · Manuelle Eingabe
  </p>
  {#if form?.problem}<p role="alert">
      {form.problem} <a href={path + '/seite'}>Entwurf öffnen</a>
    </p>{/if}
  {#if data.step === 'edit'}
    <form class="paper" method="POST" action="?/save">
      <input type="hidden" name="version" value={d?.version ?? ''} />
      <label
        >Öffentlicher Gedenktext · de<textarea
          required
          name="story"
          rows="6"
          maxlength="8000"
          value={p?.story ?? ''}
        ></textarea></label
      >
      <p>Keine privaten Beiträge, Namen von Paten oder Gesprächsnotizen übernehmen.</p>
      {#if data.cat.asset}
        <img src={'/api/gedenken/' + data.id + '?preview=1'} alt={data.cat.alt ?? ''} />
        <label class="choice"
          ><input name="photo" type="checkbox" checked={!!d?.photo} />Profilfoto für die Gedenkseite
          übernehmen</label
        >
        <label
          >Alternativtext<input
            name="alt"
            maxlength="300"
            value={p?.alt ?? data.cat.alt ?? ''}
          /></label
        >
        <label class="choice"
          ><input name="rights" type="checkbox" />Nutzungsrechte für die Gedenkseite geprüft</label
        >
      {/if}
      {#each alternatives as lang (lang)}
        <label
          >Übersetzung · {lang}<textarea
            {lang}
            name={lang + '-story'}
            rows="3"
            maxlength="8000"
            value={p?.translations[lang]?.story ?? ''}
          ></textarea></label
        >
        {#if data.cat.asset}<label
            >Alternativtext · {lang}<input
              {lang}
              name={lang + '-alt'}
              maxlength="300"
              value={p?.translations[lang]?.alt ?? ''}
            /></label
          >{/if}
      {/each}
      <button disabled={offline}>Entwurf speichern und prüfen</button>
    </form>
  {:else if d && p && data.step === 'review'}
    <Memorial
      id={data.id}
      name={data.cat.name}
      locale="de"
      copy={copyFor(p, 'de')}
      image={!!d.photo}
      preview
    />
    {#if d.photo}<p>Alternativtext · {p.alt}</p>{/if}
    <a href={path + '/seite'}>Bearbeiten</a>
    <form class="paper" method="POST" action="?/review">
      <input type="hidden" name="version" value={d.version} />
      {#each [['target', 'Katze und Ort geprüft'], ['source', 'Manuelle Quelle bestätigt'], ['media', 'Foto, Bildrechte und Alternativtexte geprüft'], ['changes', 'Gedenktext und persönliche Kontakte geprüft'], ['public', 'Öffentliche Seite ohne private Inhalte bestätigt']] as check (check[0])}
        <label class="choice"
          ><input name={check[0]} type="checkbox" required value="yes" />{check[1]}</label
        >
      {/each}
      {#each locales as lang (lang)}
        {#if lang !== 'de' && p.translations[lang]}<p {lang}>
            {p.translations[lang]?.story} · {p.translations[lang]?.alt}
          </p>{/if}
        <label class="choice"
          ><input
            type="checkbox"
            required
            name={lang}
            value={lang === 'de' || p.translations[lang] ? 'approved' : 'fallback'}
          />{lang} · {lang === 'de' || p.translations[lang]
            ? 'Fassung geprüft'
            : 'Deutsch mit Hinweis verwenden'}</label
        >
      {/each}
      <button disabled={offline}>Zur Vorschau</button>
    </form>
  {:else if d && p && d.approval}
    <div class="languages">
      {#each locales as lang (lang)}<a
          aria-current={lang === data.lang ? 'page' : undefined}
          href={path + '/seite?step=preview&lang=' + lang}>{lang}</a
        >{/each}
    </div>
    <Memorial
      id={data.id}
      name={data.cat.name}
      locale={data.lang}
      copy={copyFor(p, data.lang)}
      image={!!d.photo}
      preview
    />
    <p>
      Öffentliche Gedenkseite · {d.photo ? '1 Foto' : 'Ohne Foto'} · 4 Sprachentscheidungen · Keine Benachrichtigungen
      oder Patenschaftsangebote.
    </p>
    <a href={path + '/seite?step=review'}>Zurück zur Prüfung</a>
    <FinalReview
      subject={data.cat.name || 'Mitfutter-Katze'}
      placement="Öffentliche Gedenkseite · Keine Patenschaftsangebote"
      ><form action="?/publish" method="POST" onsubmit={() => (busy = true)}>
        <input type="hidden" name="version" value={d.version} />
        <input type="hidden" name="approval" value={d.approval} />
        <input type="hidden" name="confirm" value="publish" />
        <button disabled={offline || busy}>Gedenkseite veröffentlichen</button>
      </form></FinalReview
    >
  {/if}
{/if}

<style>
  form {
    max-width: 820px;
    margin: auto;
  }
  textarea {
    width: 100%;
    display: block;
    font: inherit;
    padding: 12px;
    border-radius: 14px;
  }
  img {
    max-width: 100%;
    max-height: 300px;
  }
  .languages a {
    padding: 10px 18px;
  }
  [aria-current] {
    color: var(--kh-palette-rose);
    text-decoration: underline;
  }
</style>
