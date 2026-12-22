<script lang="ts">
  import { page } from '$app/state'
  import PreviewFrame from '$lib/PreviewFrame.svelte'
  import FinalReview from '$lib/FinalReview.svelte'
  import WritingHelp from '$lib/WritingHelp.svelte'
  import Story from '$lib/Story.svelte'
  import { alternatives } from '$lib/profile'
  import { locales } from '$lib/i18n'
  let { data, form } = $props()
  let d = $derived(data.draft),
    p = $derived(d?.content),
    base = $derived('/' + data.locale + '/admin/inhalte'),
    path = $derived(base + '/' + data.entry)
  let busy = $state(false),
    offline = $state(typeof navigator !== 'undefined' && !navigator.onLine)
</script>

<svelte:window onoffline={() => (offline = true)} ononline={() => (offline = false)} />
{#if !data.assistant && page.url.searchParams.has('vorschau')}<PreviewFrame
    version={d?.published ? null : d?.version}
    >{#if d}<Story item={d} locale={data.lang} preview />{/if}</PreviewFrame
  >{:else if !data.assistant}<h1>{p?.title ?? data.live?.content.title ?? 'Geschichte'}</h1>
  <p>{data.live ? 'Veröffentlicht' : 'Entwurf'}</p>{:else}
  <a href={base}>← Geschichten</a>
  <h1>
    {data.step === 'edit'
      ? 'Website & Sprachen'
      : data.step === 'review'
        ? 'Prüfung'
        : 'Vorschau & Zusammenfassung'}
  </h1>
  {#if data.live}<a href={'/' + data.locale + '/admin/verlauf?entity=' + data.entry}
      >Versionsverlauf →</a
    >{/if}
  {#if d?.restoredFrom && !d.published}<p role="status">
      Entwurf aus Version {d.restoredFrom.slice(-8)} · Rechte, Texte und Sprachen erneut prüfen.
    </p>{/if}
  {#if form?.problem}<p role="alert">{form.problem}</p>{/if}
  {#if data.step === 'edit'}
    <form method="POST" action="?/save" enctype="multipart/form-data">
      <input name="entry" type="hidden" value={data.entry} />
      <input name="version" type="hidden" value={d?.version ?? ''} />
      <div class="split">
        <section class="paper">
          <h2>Eine Geschichte</h2>
          <label
            >Aktionsbericht<select name="campaign" value={d?.campaign ?? ''}
              ><option value="">Ohne Aktion</option>
              {#each data.campaigns as campaign (campaign.id)}<option value={campaign.id}
                  >{campaign.title}</option
                >{/each}
            </select></label
          >
          <label>Titel<input name="title" required maxlength="160" value={p?.title ?? ''} /></label>
          <label
            >Deutscher Ausgangstext<textarea
              name="story"
              required
              rows="7"
              maxlength="10000"
              value={p?.story ?? ''}
            ></textarea></label
          ><WritingHelp
            section="story"
            task={data.entry}
            language="de"
            version={d?.version ?? ''}
            enabled={data.canSuggest}
          />
          <label>Ort<input name="location" required value={p?.location ?? ''} /></label>
          <label
            >Öffentlicher Autorenname<input name="byline" required value={p?.byline ?? ''} /></label
          >
          <label>Öffentliche Quelle<input name="source" required value={p?.source ?? ''} /></label>
        </section>
        <section class="paper">
          {#if d?.image}<img
              src={'/api/stories/' + d.version + '?preview=1'}
              alt={p?.alt ?? ''}
            />{/if}
          <label
            >Foto {d?.image ? 'ersetzen' : 'hinzufügen'} · bis 8 MiB<input
              name="photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
            /></label
          >
          <label>Alternativtext<input name="alt" value={p?.alt ?? ''} /></label>
          <label>Bildunterschrift<input name="caption" value={p?.caption ?? ''} /></label>
          <label class="choice"
            ><input name="rights" required type="checkbox" value="yes" />Bildrechte und Quelle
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
                >Geschichte<textarea
                  name={lang + '-story'}
                  rows="5"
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
        </section>
      </div>
    </form>
  {:else if d && p}
    {#if d.campaign}<p>
        Aktionsbericht · {data.campaigns.find((c) => c.id === d?.campaign)?.title}
      </p>{/if}
    <p>Aktuelles und Wirkung · Öffentlich · Manuelle Eingabe · 0 E-Mails</p>
    <p>
      {data.live ? 'Überarbeitung von „' + data.live.content.title + '“' : 'Neue Geschichte'} · {p.title}
      · {p.location}
    </p>
    {#if data.live}<details>
        <summary>Veröffentlichte Fassung vergleichen</summary><Story
          item={data.live}
          locale={data.lang}
        />
      </details>{/if}
    <Story item={d} locale={data.lang} preview />
    <p>Alternativtext · {p.alt || 'Ohne Foto'} · Rechte bestätigt</p>
    <a href={path}>Bearbeiten</a>
    {#if data.step === 'review'}
      <form class="paper" action="?/review" method="POST">
        <input name="version" type="hidden" value={d.version} />
        {#each [['target', 'Geschichte und Ort geprüft'], ['changes', 'Änderungen geprüft'], ['source', 'Quelle und Autor geprüft'], ['media', 'Rechte und Bildtexte geprüft'], ['public', 'Öffentliche Zielgruppe bestätigt']] as field (field[0])}
          <label class="choice"
            ><input type="checkbox" required name={field[0]} value="yes" />{field[1]}</label
          >
        {/each}
        {#each locales as lang (lang)}
          {#if lang !== 'de' && p.translations[lang]}
            <p {lang}>
              {p.translations[lang]?.title} · {p.translations[lang]?.story} · {p.translations[lang]
                ?.alt} · {p.translations[lang]?.caption}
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
    {:else}
      {#each locales as lang (lang)}<a
          aria-current={lang === data.lang ? 'page' : undefined}
          class="lang"
          href={path + '?step=preview&lang=' + lang}>{lang}</a
        >{/each}
      <FinalReview subject={p.title} placement="Öffentlich · Aktuelles und Geschichte"
        ><form method="POST" action="?/publish" onsubmit={() => (busy = true)}>
          <input type="hidden" name="version" value={d.version} />
          <input type="hidden" name="approval" value={d.approval} />
          <input type="hidden" name="confirm" value="publish" />
          <button disabled={offline || busy}>Geschichte veröffentlichen</button>
        </form></FinalReview
      >
    {/if}
  {/if}
{/if}

<style>
  .split {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 24px;
  }
  section {
    min-width: 0;
    width: 100%;
  }
  textarea {
    width: 100%;
    display: block;
    font: inherit;
    color: inherit;
    border-radius: 12px;
    padding: 12px;
  }
  img {
    width: 100%;
    max-height: 420px;
    object-fit: contain;
  }
  details[open] {
    position: static;
    box-shadow: none;
    padding: 0;
  }
  .lang {
    margin: 0 1rem;
  }
</style>
