<script lang="ts">
  import { routePrefix } from '$lib/routePrefix'
  import IdHint from '$lib/components/common/IdHint.svelte'
  import { assistantName } from '$lib/kai/workspace'
  import type { PageData } from './$types'
  import type { Campaign } from '$lib/server/content/campaigns'
  import Meter from '$lib/components/giving/Campaign.svelte'
  import { appeal, day } from '$lib/journey'
  import { money, when } from '$lib/giving'
  import { languages } from '$lib/association'
  import { locales, type Locale } from '$lib/i18n'
  import { revealTab } from '$lib/navigation/tabMotion'
  import Icon from '$lib/Icon.svelte'
  let { data, preview }: { data: PageData; preview: Campaign | null } = $props()
  let language = $state<Locale>('de')
  let showDraft = $state(false)
  let live = $derived(data.live)
  let pending = $derived(data.draft?.version && !data.draft.published ? preview : null)
  let selected = $derived(showDraft && pending ? pending : (live ?? pending))
  let draft = $derived(selected === pending)
  let copy = $derived(selected && appeal(selected, language))
  let meta = $derived(data.details?.versions.find((v) => v.version === selected?.revision))
  let base = $derived(routePrefix() + '/admin')
</script>

<div class="fundraiser">
  <div class="links">
    <a class="back-link" href={base + '/aktionen'}>Alle Aktionen</a>
    {#if live?.revision}<a href={base + '/verlauf?entity=' + data.id}
        >Versionsverlauf <Icon name="arrow" size={16} /></a
      >{/if}
  </div>
  {#if selected && copy}
    <div class="controls">
      {#if live && pending}
        <div role="group" aria-label="Fassung">
          <button aria-pressed={!draft} onclick={() => (showDraft = false)}>Veröffentlicht</button>
          <button aria-pressed={draft} onclick={() => (showDraft = true)}>Mein Entwurf</button>
        </div>
      {/if}
      <label
        >Sprache<select bind:value={language}>
          {#each locales as lang (lang)}<option value={lang}
              >{languages[lang]}{lang !== 'de' && !selected.translations?.[lang]
                ? ' · auf Deutsch'
                : ''}</option
            >{/each}
        </select></label
      >
    </div>
    {#key selected.revision + language}
      <div {@attach revealTab}>
        <div class="intro">
          <div class="tags">
            <strong
              >{draft
                ? data.draft?.approval
                  ? 'Geprüfter Entwurf'
                  : 'Entwurf'
                : selected.open
                  ? 'Offen'
                  : 'Abgeschlossen'}</strong
            >
            {#if meta?.restored}<strong>Wiederhergestellt</strong>{/if}
            {#if copy.demo}<strong>Beispielaktion</strong>{/if}
            {#if live && draft}<span>Unveröffentlichte Änderungen</span>{/if}
          </div>
          {#if copy.lang !== language}<p role="status">
              Diese Fassung liegt noch nicht vor. Du liest den deutschen Text.
            </p>{/if}
          <h1 lang={copy.lang}>{copy.title}</h1>
          <IdHint value={data.id} label="Aktion" />
          {#if copy.src}<img
              src={copy.src + (draft ? '?preview=1' : '')}
              alt={copy.alt ?? ''}
              lang={copy.lang}
            />{/if}
          <p class="purpose" lang={copy.lang}>{copy.purpose}</p>
          {#if copy.story}<p class="story" lang={copy.lang}>{copy.story}</p>{/if}
          {#if draft}<p>
              Geplantes Ziel <b>{money(data.locale, selected.target)}</b> · Bis {day(
                selected,
                data.locale,
              )}
            </p>{/if}
        </div>
        {#if live}
          <section class="results">
            <h2>{draft ? 'Veröffentlichte Aktion' : live.open ? 'Spendenstand' : 'Ergebnis'}</h2>
            {#if draft}<p>{live.title} · {live.open ? 'Offen' : 'Abgeschlossen'}</p>{/if}
            <Meter campaign={live} locale={data.locale} meterOnly />
            <dl class="amounts">
              <div>
                <dt>Bestätigt</dt>
                <dd>{money(data.locale, live.settled)}</dd>
              </div>
              <div>
                <dt>Erstattungen</dt>
                <dd>{money(data.locale, live.refunds)}</dd>
              </div>
              <div>
                <dt>Netto</dt>
                <dd>{money(data.locale, live.total)}</dd>
              </div>
            </dl>
            {#if live.closedAt}<p>
                Abgeschlossen am {when(data.locale, live.closedAt)}
              </p>{:else if !live.open}<p>Die Frist ist abgelaufen.</p>{/if}
            <a href={'/' + language + '/aktionen/' + live.slug}
              >Öffentliche Aktion ansehen <Icon name="arrow" size={16} /></a
            >
          </section>
        {/if}
        <section>
          <h2>Redaktion</h2>
          <dl class="facts">
            <div>
              <dt>Spendenziel</dt>
              <dd>{money(data.locale, selected.target)}</dd>
            </div>
            <div>
              <dt>Geplantes Ende</dt>
              <dd>{day({ closes: selected.closes }, data.locale)}</dd>
            </div>
            <div>
              <dt>Hervorgehoben</dt>
              <dd>{meta?.featured ? 'Ja' : 'Nein'}</dd>
            </div>
            <div>
              <dt>Sprachfassungen</dt>
              <dd>
                {locales
                  .filter((l) => l === 'de' || selected.translations?.[l])
                  .map((l) => languages[l])
                  .join(', ')}
              </dd>
            </div>
            <div>
              <dt>Alternativtext</dt>
              <dd lang={copy.lang}>
                {copy.alt || (selected.image ? 'Keine Angabe' : 'Kein eigenes Foto')}
              </dd>
            </div>
            {#if meta?.source}<div>
                <dt>Interne Quelle</dt>
                <dd>{meta.source}</dd>
              </div>{/if}
            {#if meta}<div>
                <dt>Fassung gespeichert</dt>
                <dd>{when(data.locale, meta.saved)}</dd>
              </div>{/if}
            {#if meta?.published}<div>
                <dt>Fassung veröffentlicht</dt>
                <dd>{when(data.locale, meta.published)}</dd>
              </div>{/if}
            <div>
              <dt>Erstmals veröffentlicht</dt>
              <dd>
                {data.details?.released
                  ? when(data.locale, data.details.released)
                  : 'Noch nicht veröffentlicht'}
              </dd>
            </div>
          </dl>
        </section>
        {#if data.details?.reports.length}
          <section>
            <h2>Aktionsberichte</h2>
            {#each data.details.reports as report (report.entry)}
              <a href={routePrefix() + '/aktuelles/' + report.entry}
                >{report.title} · {when(data.locale, report.published)}
                <Icon name="arrow" size={16} /></a
              >
            {/each}
          </section>
        {/if}
      </div>
    {/key}
  {:else}<h1>Neue Aktion</h1>
    <p>Starte mit {assistantName} eine Spendenaktion.</p>{/if}
</div>
<svelte:head
  ><title
    >{selected ? appeal(selected, language).title : 'Neue Aktion'} · KatzenHerz Redaktion</title
  ></svelte:head
>

<style>
  .fundraiser {
    container-type: inline-size;
    overflow-wrap: anywhere;
    max-width: 900px;
    margin-inline: 0;
  }
  .links,
  .controls,
  .tags,
  label,
  [role='group'],
  a {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  .links {
    justify-content: space-between;
  }
  .links a,
  button,
  label {
    font-size: var(--kh-size-label);
    font-weight: 800;
  }
  a {
    min-height: 44px;
    color: var(--kh-palette-berry);
    text-decoration: underline;
    text-underline-offset: 4px;
  }
  .controls {
    margin: 12px 0 20px;
    gap: 16px;
  }
  select {
    font-size: var(--kh-size-body);
    min-height: 44px;
    max-width: 100%;
  }
  .controls button,
  strong {
    border-radius: 24px;
    padding: 6px 12px;
    background: #edf1e8;
    color: #244537;
  }
  .controls button {
    width: auto;
    min-height: 44px;
  }
  .controls button[aria-pressed='true'] {
    background: #244537;
    color: white;
  }
  .intro,
  section {
    background: var(--kh-palette-cream);
    border-radius: 24px;
    padding: clamp(16px, 4cqi, 32px);
    margin-bottom: 18px;
  }
  .tags {
    font-size: var(--kh-size-label);
  }
  h1 {
    font-size: var(--kh-size-preview);
    margin: 18px 0;
    line-height: 1.13;
  }
  img {
    display: block;
    width: 100%;
    height: auto;
    max-height: 380px;
    object-fit: contain;
    background: #fffaf4;
    border-radius: 16px;
    margin-bottom: 20px;
  }
  .purpose,
  .story {
    line-height: 1.7;
    font-size: var(--kh-size-reading);
    white-space: pre-wrap;
    margin: 0;
  }
  .results {
    background: #edf1e8;
  }
  h2 {
    font-size: var(--kh-size-card);
    margin: 0;
  }
  .facts > div {
    display: grid;
    grid-template-columns: 36% minmax(0, 1fr);
    gap: 8px;
    padding: 12px 0;
    border-top: 1px solid #dedacd;
  }
  .amounts {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
  }
  dt {
    color: #506659;
  }
  dd {
    margin: 0;
    font-weight: 800;
  }
  @container (max-width:540px) {
    .facts > div {
      grid-template-columns: 1fr;
      gap: 2px;
    }
    .links a,
    button {
      font-size: var(--kh-size-small);
    }
    .links a {
      gap: 3px;
    }
    .amounts {
      grid-template-columns: 1fr;
    }
    .amounts > div {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 4px;
    }
  }
</style>
