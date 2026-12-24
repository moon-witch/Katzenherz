<script lang="ts">
  import { routePrefix } from '$lib/routePrefix'
  import IdHint from '$lib/components/common/IdHint.svelte'
  import type { PageData } from './$types'
  import { localStory } from '$lib/editorial/story'
  import { languages } from '$lib/association'
  import { locales, type Locale } from '$lib/i18n'
  import { when } from '$lib/giving'
  import { revealTab } from '$lib/navigation/tabMotion'
  import Icon from '$lib/Icon.svelte'
  let { data, draft }: { data: PageData; draft: NonNullable<PageData['draft']> } = $props()
  let language = $state<Locale>('de')
  let live = $state(false)
  let item = $derived(live && data.live ? data.live : draft)
  let meta = $derived(data.editions.find((e) => e.version === item.version))
  let copy = $derived(localStory(item, language))
  let base = $derived(routePrefix() + '/admin')
  let source = $derived(item.content.source)
  let archive = $derived(
    meta?.archive ||
      source === 'https://www.katzenherz.ch/blog/pirate' ||
      /^https:\/\/www\.katzenherz\.ch\/(kreta|elefsiaathen)#/.test(source),
  )
</script>

<svelte:head><title>{copy.title} · KatzenHerz Redaktion</title></svelte:head>
<div class="reader">
  <div class="links">
    <a href={base + '/inhalte'}><Icon name="left" size={16} />Geschichten</a><a
      href={base + '/verlauf?entity=' + data.entry}
      >Versionsverlauf <Icon name="arrow" size={16} /></a
    >
  </div>
  <div class="controls">
    {#if data.live && !draft.published}
      <div role="group" aria-label="Fassung">
        <button aria-pressed={!live} onclick={() => (live = false)}>Mein Entwurf</button>
        <button aria-pressed={live} onclick={() => (live = true)}>Veröffentlicht</button>
      </div>
    {/if}
    <label
      >Sprache<select bind:value={language}>
        {#each locales as lang (lang)}<option value={lang}
            >{languages[lang]}{lang !== 'de' && !item.content.translations[lang]
              ? ' · auf Deutsch'
              : ''}</option
          >{/each}
      </select></label
    >
  </div>
  {#key item.version + language}
    <article {@attach revealTab}>
      <div class="mast">
        <div class="tags">
          <strong
            >{item.published
              ? 'Veröffentlicht'
              : draft.approval
                ? 'Geprüfter Entwurf'
                : 'Entwurf'}</strong
          >
          {#if archive}<strong>Archiv</strong>{/if}
          {#if meta?.restored}<strong>Wiederhergestellt</strong>{/if}
          {#if meta?.campaignTitle}Aktionsbericht · {meta.campaignTitle}{/if}
        </div>
        {#if language !== copy.language}<p role="status">
            Diese Fassung liegt noch nicht vor. Du liest den deutschen Text.
          </p>{/if}
        <h1 lang={copy.language}>{copy.title}</h1>
        <IdHint value={data.entry} label="Blogeintrag" />
        <p>{item.content.byline} · <em>{item.content.location}</em></p>
      </div>
      {#if item.image}
        <figure lang={copy.language}>
          <img
            src={'/api/stories/' + item.version + '?w=1200' + (item.published ? '' : '&preview=1')}
            alt={copy.alt}
          />
          {#if copy.caption}<figcaption>{copy.caption}</figcaption>{/if}
        </figure>
      {/if}
      <p class="text" lang={copy.language}>{copy.story}</p>
      <section>
        <h2>Redaktion</h2>
        <dl>
          {#if source}<div>
              <dt>Quelle</dt>
              <dd>
                {#if /^https:\/\//i.test(source)}<a href={source} rel="noreferrer">{source}</a
                  >{:else}{source}{/if}
              </dd>
            </div>{/if}
          {#if meta?.appeal}<div>
              <dt>Spendenaufruf</dt>
              <dd>Historischer Aufruf im Archiv</dd>
            </div>{/if}
          <div>
            <dt>Sprachfassungen</dt>
            <dd>
              {locales
                .filter((l) => l === 'de' || item.content.translations[l])
                .map((l) => languages[l])
                .join(', ')}
            </dd>
          </div>
          <div>
            <dt>Foto</dt>
            <dd>{item.image ? 'Vorhanden' : 'Kein Foto hinterlegt'}</dd>
          </div>
          {#if item.image || copy.alt || copy.caption}
            <div>
              <dt>Bildunterschrift</dt>
              <dd lang={copy.language}>{copy.caption || 'Keine Angabe'}</dd>
            </div>
            <div>
              <dt>Alternativtext</dt>
              <dd lang={copy.language}>{copy.alt || 'Keine Angabe'}</dd>
            </div>
          {/if}
          <div>
            <dt>Aktion</dt>
            <dd>{meta?.campaignTitle ?? 'Keine Zuordnung'}</dd>
          </div>
          {#if meta}<div>
              <dt>Fassung gespeichert</dt>
              <dd>{when(data.locale, meta.saved)}</dd>
            </div>{/if}
          <div>
            <dt>Auf dieser Website veröffentlicht</dt>
            <dd>
              {item.published ? when(data.locale, item.published) : 'Noch nicht veröffentlicht'}
            </dd>
          </div>
        </dl>
        {#if item.published}<a href={'/' + language + '/aktuelles/' + data.entry}
            >Öffentliche Geschichte ansehen <Icon name="arrow" size={16} /></a
          >{/if}
      </section>
    </article>
  {/key}
</div>

<style>
  .reader article {
    padding: 0;
    border: 0;
    background: transparent;
    box-shadow: none;
  }
  .reader {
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
    font-size: 15px;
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
    font-size: 16px;
    min-height: 44px;
    max-width: 100%;
  }
  button,
  strong {
    border-radius: 24px;
    padding: 6px 12px;
    background: #edf1e8;
  }
  .controls button {
    width: auto;
    color: #244537;
    min-height: 44px;
  }
  .controls button[aria-pressed='true'] {
    background: #244537;
    color: white;
  }
  .mast,
  section {
    background: var(--kh-palette-cream);
    border-radius: 24px;
    padding: clamp(18px, 4cqi, 36px);
  }
  .tags,
  figcaption {
    font-size: 15px;
  }
  h1 {
    font-size: clamp(32px, 5cqi, 48px);
    margin: 18px 0 0;
    line-height: 1.13;
  }
  .mast p {
    margin: 12px 0 0;
  }
  em {
    font-size: 1.45em;
  }
  figure {
    margin: 24px auto;
    text-align: center;
  }
  img {
    display: block;
    width: 100%;
    height: auto;
    max-height: 440px;
    object-fit: contain;
    background: #edf1e8;
    border-radius: 20px;
  }
  figcaption {
    margin-top: 8px;
  }
  .text {
    max-width: 64ch;
    margin: 32px 0;
    line-height: 1.75;
    font-size: clamp(17px, 2.4cqi, 19px);
    white-space: pre-wrap;
  }
  h2 {
    font-size: 28px;
    margin: 0;
  }
  dl > div {
    display: grid;
    grid-template-columns: 36% minmax(0, 1fr);
    gap: 8px;
    padding: 12px 0;
    border-top: 1px solid #dedacd;
  }
  dt {
    color: #506659;
  }
  dd {
    margin: 0;
    font-weight: 700;
  }
  dd a {
    display: inline;
  }
  @container (max-width:540px) {
    dl > div {
      grid-template-columns: 1fr;
      gap: 2px;
    }
    .links a,
    button {
      font-size: 14px;
    }
    .links a {
      gap: 3px;
    }
  }
</style>
