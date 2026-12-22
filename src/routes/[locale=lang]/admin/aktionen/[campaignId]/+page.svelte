<script lang="ts">
  import { page } from '$app/state'
  import PreviewFrame from '$lib/PreviewFrame.svelte'
  import { journey, appeal } from '$lib/journey'
  import FinalReview from '$lib/FinalReview.svelte'
  import WritingHelp from '$lib/WritingHelp.svelte'
  import Campaign from '$lib/Campaign.svelte'
  import { alternatives } from '$lib/profile'
  import { locales } from '$lib/i18n'
  import { money } from '$lib/giving'
  let { data, form } = $props()
  let d = $derived(data.draft),
    p = $derived(d?.content),
    live = $derived(data.live)
  let base = $derived('/' + data.locale + '/admin/aktionen'),
    path = $derived(base + '/' + data.id)
  let busy = $state(false),
    offline = $state(typeof navigator !== 'undefined' && !navigator.onLine)
  let preview = $derived(
    d && p
      ? {
          id: d.id,
          slug: d.slug,
          revision: d.version,
          title: p.title,
          purpose: p.purpose,
          alt: p.alt,
          translations: p.translations,
          image: !!d.photo,
          target: d.target,
          closes: d.closes,
          open: true,
          closedAt: null,
          total: live?.total ?? 0,
          settled: live?.settled ?? 0,
          refunds: live?.refunds ?? 0,
        }
      : null,
  )
  let item = $derived(preview && appeal(preview, data.lang))
</script>

<svelte:window onoffline={() => (offline = true)} ononline={() => (offline = false)} />
{#if !data.assistant && page.url.searchParams.has('vorschau')}<PreviewFrame
    version={d?.published ? null : d?.version}
    >{#if preview}<Campaign
        campaign={preview}
        locale={data.lang}
        detail
        preview
      />{/if}</PreviewFrame
  >{:else if !data.assistant}<h1>{p?.title ?? live?.title ?? 'Spendenaktion'}</h1>
  <p>{p?.purpose ?? live?.purpose}</p>
  {#if live}<p>
      {money(data.locale, live.total)} · {live.open ? 'Offen' : 'Abgeschlossen'}
    </p>{/if}{:else}
  <h1>
    Spendenaktion <em
      >{data.step === 'edit'
        ? 'bearbeiten'
        : data.step === 'review'
          ? 'prüfen'
          : data.step === 'preview'
            ? 'Vorschau'
            : 'abgeschlossen'}</em
    >
  </h1>
  {#if data.live}<a href={'/' + data.locale + '/admin/verlauf?entity=' + data.id}
      >Versionsverlauf →</a
    >{/if}
  {#if d?.restoredFrom && !d.published}<p role="status">
      Entwurf aus Version {d.restoredFrom.slice(-8)} · Rechte, Texte und Sprachen erneut prüfen.
    </p>{/if}
  {#if form?.problem}<p role="alert">{form.problem}</p>{/if}
  {#if offline}<p role="alert">
      Offline · Speichern und Veröffentlichen sind nur online möglich.
    </p>{/if}
  {#if live}
    <p>
      {live.open ? 'Laufende Aktion' : 'Abgeschlossen'} · Nur bestätigte Beiträge abzüglich Erstattungen
    </p>
    <Campaign campaign={live} locale={data.locale} meterOnly />
    <p>
      Bestätigt {money(data.locale, live.settled)} · Erstattungen {money(data.locale, live.refunds)}
    </p>
    <a href={'/' + data.locale + '/aktionen/' + live.slug}>Öffentliches Ergebnis →</a>
  {/if}
  {#if data.step === 'edit'}
    <form method="POST" action="?/save" enctype="multipart/form-data">
      <input type="hidden" name="id" value={data.id} />
      <input type="hidden" name="version" value={d?.version ?? ''} />
      <div class="split">
        <section class="paper">
          <label class="choice"
            ><input name="featured" type="checkbox" checked={p?.featured} />Auf der Startseite
            hervorheben</label
          ><label
            >Titel oder Name<input
              name="title"
              maxlength="160"
              required
              value={p?.title ?? d?.title ?? ''}
            /></label
          >
          <label
            >Ziel in CHF<input
              name="target"
              inputmode="decimal"
              required
              value={d ? (d.target / 100).toFixed(2) : ''}
            /></label
          >
          <label
            >Ende · einschliesslich, Zürich<input
              name="day"
              type="date"
              min={data.today}
              required
              value={d?.day ?? ''}
            /></label
          >
          <p>Status · {live ? 'Offen' : 'Entwurf'} · Erst nach Freigabe öffentlich</p>
          <label
            >Deutscher Ausgangstext · Zweck<textarea
              name="purpose"
              rows="6"
              required
              maxlength="4000"
              value={p?.purpose ?? d?.purpose ?? ''}
            ></textarea></label
          ><WritingHelp
            section="campaign"
            task={data.id}
            language="de"
            version={d?.version ?? ''}
            enabled={data.canSuggest}
          />
          <label
            >Quelle für die Redaktion<input
              name="source"
              required
              maxlength="200"
              value={p?.source ?? ''}
            /></label
          >
        </section>
        <section>
          {#if d?.photo}<img
              src={'/api/campaigns/' + d.version + '?preview=1'}
              alt={p?.alt ?? ''}
            />{/if}
          <label
            >Foto {d?.photo ? 'ersetzen' : 'hinzufügen'} · bis 8 MiB<input
              name="photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
            /></label
          >
          <label>Alternativtext<input name="alt" maxlength="300" value={p?.alt ?? ''} /></label>
          <label class="choice"
            ><input name="rights" required type="checkbox" value="yes" />Quelle und Bildrechte
            bestätigt</label
          >
          {#each alternatives as lang (lang)}
            <details>
              <summary>Fassung {lang}</summary>
              <label
                >Titel<input
                  name={lang + '-title'}
                  value={p?.translations[lang]?.title ?? ''}
                /></label
              >
              <label
                >Zweck<textarea
                  name={lang + '-purpose'}
                  rows="4"
                  value={p?.translations[lang]?.purpose ?? ''}
                ></textarea></label
              >
              <label
                >Alternativtext<input
                  name={lang + '-alt'}
                  value={p?.translations[lang]?.alt ?? ''}
                /></label
              >
            </details>
          {/each}
          <button disabled={offline}>Entwurf speichern und prüfen</button>
        </section>
      </div>
    </form>
  {:else if data.step !== 'closed' && d && p && preview}
    <p>Öffentlich · 0 E-Mails · Quelle für die Redaktion · {p.source}</p>
    {#if live}<details>
        <summary>Veröffentlichte Fassung vergleichen</summary><Campaign
          campaign={live}
          locale={data.lang}
          detail
          preview
        />
      </details>{/if}
    {#if data.step === 'preview' && item}
      <details>
        <summary>Helfen · Aktionskarte</summary><Campaign
          campaign={preview}
          locale={data.lang}
          preview
        />
      </details>
      {#if p.featured}
        <details>
          <summary>Startseite · Hauptaktion</summary>
          {#if item.src}<img src={item.src + '?preview=1'} alt={item.alt ?? ''} />{/if}
          <small>{journey[data.lang].project}</small>
          <h2 lang={item.lang}>{item.title}</h2>
          <p lang={item.lang}>{item.purpose}</p>
          <Campaign campaign={preview} locale={data.lang} preview meterOnly />
          <strong>{journey[data.lang].open}</strong>
        </details>
      {/if}
      <h2>Aktionsseite</h2>
    {/if}
    <div class={{ split: preview.image, paper: true }}>
      <Campaign campaign={preview} locale={data.lang} detail preview />
    </div>
    <p>
      {p.featured ? 'Startseite · ' : ''}Alternativtext · {p.alt || 'Ohne Foto'} · Rechte bestätigt
    </p>
    <a href={path}>Bearbeiten →</a>
    {#if data.step === 'review'}
      <form class="paper" method="POST" action="?/review">
        <input name="version" type="hidden" value={d.version} />
        {#each [['terms', 'Zweck, Ziel und Enddatum geprüft'], ['changes', 'Änderungen geprüft'], ['media', 'Quelle, Bildrechte und Alternativtexte geprüft'], ['public', 'Öffentliche Zielgruppe bestätigt']] as field (field[0])}
          <label class="choice"
            ><input type="checkbox" required name={field[0]} value="yes" />{field[1]}</label
          >
        {/each}
        {#each locales as lang (lang)}
          {#if lang !== 'de' && p.translations[lang]}<p {lang}>
              {p.translations[lang]?.title} · {p.translations[lang]?.purpose} · {p.translations[
                lang
              ]?.alt}
            </p>{/if}
          <label class="choice"
            ><input
              type="checkbox"
              name={lang}
              value={lang === 'de' || p.translations[lang] ? 'approved' : 'fallback'}
              required
            />{lang} · {lang === 'de' || p.translations[lang]
              ? 'Fassung geprüft'
              : 'Deutsch mit Hinweis verwenden'}</label
          >
        {/each}
        <button disabled={offline}>Zur Vorschau</button>
      </form>
    {:else}
      <nav>
        {#each locales as lang (lang)}<a
            aria-current={lang === data.lang ? 'page' : undefined}
            href={path + '?step=preview&lang=' + lang}>{lang}</a
          >{/each}
      </nav>
      <FinalReview
        subject={p.title}
        placement={'Öffentlich · Aktion und Helfen' + (p.featured ? ' · Startseite' : '')}
        ><form method="POST" action="?/publish" onsubmit={() => (busy = true)}>
          <input name="version" type="hidden" value={d.version} />
          <input name="approval" type="hidden" value={d.approval} />
          <input name="confirm" type="hidden" value="publish" />
          <button disabled={offline || busy}>Aktion veröffentlichen</button>
        </form></FinalReview
      >
    {/if}
  {/if}
  {#if live?.open && d && data.step === 'edit'}
    <details class="paper">
      <summary>Aktion abschliessen</summary>
      <form action="?/close" method="POST">
        <input type="hidden" name="version" value={d.version ?? ''} />
        <input type="hidden" name="revision" value={live.revision ?? ''} />
        <p>
          Neue Spenden stoppen sofort. Offene Zahlungen gehen bei Eingang zur Prüfung. Ergebnisse
          und Berichte bleiben sichtbar. Erstattungen zählen weiterhin.
        </p>
        <label class="choice"
          ><input name="confirm" value="close" type="checkbox" required />„{live.title}“ endgültig
          schliessen</label
        >
        <button disabled={offline}>Abschluss bestätigen</button>
      </form>
    </details>
  {/if}
  <a href={base}>Alle Aktionen →</a>
{/if}

<style>
  section {
    min-width: 0;
    width: 100%;
  }
  .paper,
  form,
  details,
  nav {
    margin: 1rem 0;
  }
  textarea {
    display: block;
    width: 100%;
    font: inherit;
    color: inherit;
    padding: 12px;
    border-radius: 12px;
  }
  img {
    width: 96%;
    max-height: 420px;
    object-fit: contain;
    transform: rotate(-3deg);
    border: 10px solid white;
    margin: 1rem auto;
  }
  details[open] {
    position: static;
    box-shadow: none;
  }
  nav {
    display: flex;
    gap: 1rem;
  }
  a,
  summary {
    color: var(--kh-palette-rose);
  }
</style>
