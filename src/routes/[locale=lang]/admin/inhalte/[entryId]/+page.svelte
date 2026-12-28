<script lang="ts">
  import FormSection from '$lib/components/common/FormSection.svelte'
  import MediaRights from '$lib/components/editorial/MediaRights.svelte'
  import { assistantName } from '$lib/kai/workspace'
  import StoryDetails from './StoryDetails.svelte'
  import EditorialReview from '$lib/components/editorial/EditorialReview.svelte'
  import { page } from '$app/state'
  import PreviewFrame from '$lib/components/editorial/PreviewFrame.svelte'
  import FinalReview from '$lib/components/editorial/FinalReview.svelte'
  import WritingHelp from '$lib/components/editorial/WritingHelp.svelte'
  import Story from '$lib/components/public/Story.svelte'
  import FieldTranslations from '$lib/components/editorial/FieldTranslations.svelte'
  import { locales } from '$lib/i18n'
  let { data, form } = $props()
  let d = $derived(data.draft),
    p = $derived(d?.content),
    base = $derived(data.prefix + '/admin/inhalte'),
    path = $derived(base + '/' + data.entry)
  let busy = $state(false),
    offline = $state(typeof navigator !== 'undefined' && !navigator.onLine)
</script>

<svelte:window onoffline={() => (offline = true)} ononline={() => (offline = false)} />
{#if !data.assistant && page.url.searchParams.has('vorschau')}<PreviewFrame
    version={d?.published ? null : d?.version}
    >{#if d}<Story item={d} locale={data.lang} preview />{/if}</PreviewFrame
  >{:else if !data.assistant}{#key data.entry}{#if d}<StoryDetails {data} draft={d} />{:else}<h1>
        Neue Geschichte
      </h1>
      <p>Schreib mit {assistantName} eine Geschichte.</p>{/if}{/key}{:else}
  <a class="back-link" href={base}>Geschichten</a>
  <h1>
    {data.step === 'edit'
      ? 'Geschichte bearbeiten'
      : data.step === 'review'
        ? 'Prüfung'
        : 'Vorschau & Zusammenfassung'}
  </h1>
  {#if data.live}<a href={data.prefix + '/admin/verlauf?entity=' + data.entry}>Versionsverlauf →</a
    >{/if}
  {#if d?.restoredFrom && !d.published}<p role="status">
      Wiederhergestellter Entwurf · Texte und Sprachen erneut prüfen.
    </p>{/if}
  {#if form?.problem}<p role="alert">{form.problem}</p>{/if}
  {#if data.step === 'edit'}
    <form method="POST" action="?/save" enctype="multipart/form-data">
      <input name="entry" type="hidden" value={data.entry} />
      <input name="version" type="hidden" value={d?.version ?? ''} />
      <div class="paper edit-sections">
        <FormSection title="Beitrag">
          <label
            >Aktionsbericht<small
              >Verknüpft die Geschichte mit einer Spendenaktion und zeigt sie dort als Bericht.
              Sonst „Ohne Aktion“ wählen.</small
            ><select name="campaign" value={d?.campaign ?? ''}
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
        </FormSection><FormSection title="Herkunft">
          <label>Ort<input name="location" required value={p?.location ?? ''} /></label>
          <label
            >Öffentlicher Autorenname<input name="byline" required value={p?.byline ?? ''} /></label
          >
          <label
            >Öffentliche Quelle (optional)<input
              name="source"
              maxlength="160"
              value={p?.source ?? ''}
            /></label
          >
        </FormSection><FormSection title="Foto">
          {#if d?.image}<img
              src={'/api/stories/' + d.version + '?preview=1'}
              alt={p?.alt ?? ''}
            />{/if}
          <label
            >Titelbild {d?.image ? 'ersetzen' : 'hinzufügen'} · bis 8 MiB<input
              name="photo"
              data-src={d?.image ? '/api/stories/' + d.version + '?preview=1' : undefined}
              data-cover
              type="file"
              accept="image/jpeg,image/png,image/webp"
            /></label
          >
          {#if d?.image}<label
              ><input type="checkbox" name="removePhoto" /> Titelbild entfernen</label
            >{/if}
          <label>Alternativtext<input name="alt" value={p?.alt ?? ''} /></label>
          <label>Bildunterschrift<input name="caption" value={p?.caption ?? ''} /></label>
          <MediaRights mandatory photo={!!d?.image} confirmed={!d?.importedPhoto} />
        </FormSection><FieldTranslations
          >{#snippet fields(lang)}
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
          {/snippet}</FieldTranslations
        >
        <button disabled={offline}>Entwurf speichern und prüfen</button>
      </div>
    </form>
  {:else if d && p}
    {#if d.campaign}<p>
        Aktionsbericht · {data.campaigns.find((c) => c.id === d?.campaign)?.title}
      </p>{/if}
    <p>Aktuelles und Wirkung · Öffentlich · {p.title} · {p.location}</p>
    {#if data.step === 'preview'}<Story item={d} locale={data.lang} preview />
    {:else if d.image}<details>
        <summary>Bild und Beitrag ansehen</summary><Story item={d} locale="de" preview />
      </details>{/if}
    <a href={path}>Bearbeiten</a>
    {#if data.step === 'review'}
      {#if data.changes}<p>
          {data.changes.changed.length} geänderte Felder · Öffentlicher Beitrag
        </p>{/if}
      <form class="paper" action="?/review" method="POST">
        <input name="version" type="hidden" value={d.version} />
        <EditorialReview kind="story" media={d.image} content={p} prior={data.live?.content} />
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
