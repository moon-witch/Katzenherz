<script lang="ts">
  import FormSection from '$lib/components/common/FormSection.svelte'
  import MediaRights from '$lib/components/editorial/MediaRights.svelte'
  import ConfirmButton from '$lib/components/common/ConfirmButton.svelte'
  import CampaignDetails from './CampaignDetails.svelte'
  import EditorialReview from '$lib/components/editorial/EditorialReview.svelte'
  import { page } from '$app/state'
  import PreviewFrame from '$lib/components/editorial/PreviewFrame.svelte'
  import HomeCampaign from '$lib/components/giving/HomeCampaign.svelte'
  import FinalReview from '$lib/components/editorial/FinalReview.svelte'
  import WritingHelp from '$lib/components/editorial/WritingHelp.svelte'
  import CampaignStory from '$lib/components/giving/CampaignStory.svelte'
  import Campaign from '$lib/components/giving/Campaign.svelte'
  import FieldTranslations from '$lib/components/editorial/FieldTranslations.svelte'
  import { locales } from '$lib/i18n'
  import { money, when } from '$lib/giving'
  let { data, form } = $props()
  let d = $derived(data.draft),
    p = $derived(d?.content),
    live = $derived(data.live)
  let base = $derived(data.prefix + '/admin/aktionen'),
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
          story: p.story,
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
  >{:else if !data.assistant}{#key data.id}<CampaignDetails {data} {preview} />{/key}{:else}
  <h1>
    Spendenaktion <em
      >{data.manage
        ? 'verwalten'
        : data.step === 'edit'
          ? 'bearbeiten'
          : data.step === 'review'
            ? 'prüfen'
            : data.step === 'preview'
              ? 'Vorschau'
              : 'abgeschlossen'}</em
    >
  </h1>
  {#if data.live}<a href={data.prefix + '/admin/verlauf?entity=' + data.id}>Versionsverlauf →</a
    >{/if}
  {#if d?.restoredFrom && !d.published}<p role="status">
      Wiederhergestellter Entwurf · Texte und Sprachen erneut prüfen.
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
    {#if !data.manage}<a href={data.prefix + '/aktionen/' + live.slug}>Öffentliches Ergebnis →</a
      >{/if}
  {/if}
  {#if data.manage}
    {#if live}<h2>{live.title}</h2>{/if}
    <p>{live?.purpose ?? p?.purpose}</p>
    {#if live && !live.open}<p>
        Diese Aktion ist bereits abgeschlossen. Die Ergebnisse bleiben sichtbar.
      </p>{/if}
    {#if d?.version && !d.published && p}
      <form
        class="paper"
        method="POST"
        action={data.prefix + '/admin/werkstatt/entwuerfe?/archive'}
      >
        <input type="hidden" name="version" value={d.version} />
        <p>{live ? 'Unveröffentlichte Änderungen' : 'Entwurf'} · {p.title}</p>
        <ConfirmButton
          label="Entwurf verwerfen"
          value="archive"
          disabled={offline}
          question={'Entwurf „' + p.title + '“ verwerfen? Veröffentlichungen bleiben erhalten.'}
        />
      </form>
    {/if}
  {:else if data.step === 'edit'}
    <form method="POST" action="?/save" enctype="multipart/form-data">
      <input type="hidden" name="id" value={data.id} />
      <input type="hidden" name="version" value={d?.version ?? ''} />
      <div class="paper edit-sections">
        <FormSection title="Ziel und Laufzeit">
          <label class="choice"
            ><input name="featured" type="checkbox" checked={p?.featured} />Bei automatischer
            Auswahl bevorzugen</label
          ><small>Eine feste Hauptaktion unter „Startseite gestalten“ hat Vorrang.</small><label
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
        </FormSection><FormSection title="Spendenzweck">
          <label
            >Kurzbeschreibung für die Karten und den Spendenbereich<textarea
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
            >Geschichte der Aktion (optional)
            <small
              >Unter dem Spendenbereich ist Platz für Hintergründe, die betroffenen Katzen und eure
              Pläne. Eine Leerzeile beginnt einen neuen Absatz.</small
            >
            <textarea name="story" rows="9" maxlength="8000" value={p?.story ?? ''}></textarea>
          </label>
          <label
            >Quelle für die Redaktion (optional)<input
              name="source"
              maxlength="200"
              value={p?.source ?? ''}
            /></label
          >
        </FormSection><FormSection title="Foto">
          {#if d?.photo}<img
              src={'/api/campaigns/' + d.version + '?preview=1'}
              alt={p?.alt ?? ''}
            />{/if}
          <label
            >Titelbild {d?.photo ? 'ersetzen' : 'hinzufügen'} · bis 8 MiB<input
              name="photo"
              data-src={d?.photo ? '/api/campaigns/' + d.version + '?preview=1' : undefined}
              data-cover
              type="file"
              accept="image/jpeg,image/png,image/webp"
            /></label
          >
          <label>Alternativtext<input name="alt" maxlength="300" value={p?.alt ?? ''} /></label>
          <MediaRights mandatory />
        </FormSection><FieldTranslations
          >{#snippet fields(lang)}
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
              >Geschichte der Aktion<textarea
                name={lang + '-story'}
                maxlength="8000"
                rows="7"
                value={p?.translations[lang]?.story ?? ''}
              ></textarea></label
            >
            <label
              >Alternativtext<input
                name={lang + '-alt'}
                value={p?.translations[lang]?.alt ?? ''}
              /></label
            >
          {/snippet}</FieldTranslations
        >
        <button disabled={offline}>Entwurf speichern und prüfen</button>
      </div>
    </form>
  {:else if data.step !== 'closed' && d && p && preview}
    <p>
      Öffentlich · 0 E-Mails{#if p.source}
        · Quelle für die Redaktion · {p.source}{/if}
    </p>
    {#if live}<details>
        <summary>Veröffentlichte Fassung vergleichen</summary><Campaign
          campaign={live}
          locale={data.lang}
          detail
          preview
        /><CampaignStory campaign={live} locale={data.lang} />
      </details>{/if}
    {#if data.step === 'preview'}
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
          <HomeCampaign campaign={preview} locale={data.lang} settings={data} preview />
        </details>
      {/if}
      <h2>Aktionsseite</h2>
    {/if}
    {#if data.step === 'preview'}
      <div class={{ split: preview.image, paper: true }}>
        <Campaign campaign={preview} locale={data.lang} detail preview />
      </div>
      <CampaignStory campaign={preview} locale={data.lang} />
    {:else}<CampaignStory campaign={preview} locale={data.lang} />
      <p>{p.title} · {money(data.locale, d.target)} · {when(data.locale, d.closes)}</p>
      {#if d.photo}<details>
          <summary>Aktionsbild ansehen</summary><Campaign
            campaign={preview}
            locale="de"
            detail
            preview
          />
        </details>{/if}
    {/if}
    <a href={path}>Bearbeiten →</a>
    {#if data.step === 'review'}
      <form class="paper" method="POST" action="?/review">
        <input name="version" type="hidden" value={d.version} />
        <EditorialReview
          kind="campaign"
          media={!!d.photo}
          content={{
            ...p,
            target: money(data.locale, d.target),
            closes: when(data.locale, d.closes),
          }}
          prior={live
            ? {
                ...live,
                target: money(data.locale, live.target),
                closes: when(data.locale, live.closes),
              }
            : undefined}
        />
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
    <form class="paper" action="?/close" method="POST">
      <input type="hidden" name="version" value={d.version ?? ''} />
      <input type="hidden" name="revision" value={live.revision ?? ''} />
      <ConfirmButton
        label="Aktion abschliessen"
        action="Abschluss bestätigen"
        value="close"
        disabled={offline}
        question={'„' +
          live.title +
          '“ endgültig schliessen? Neue Spenden stoppen sofort. Offene Zahlungen gehen bei Eingang zur Prüfung. Ergebnisse und Berichte bleiben sichtbar. Erstattungen zählen weiterhin.'}
      />
    </form>
  {/if}
  <a href={base + (data.manage ? '?manage=1' : '')}>Alle Aktionen →</a>
{/if}

<style>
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
