<script lang="ts">
  import { routePrefix } from '$lib/routePrefix'
  import IdHint from '$lib/components/common/IdHint.svelte'
  import type { PageData } from './$types'
  import { localCopy, mediaURL } from '$lib/profile'
  import { when } from '$lib/giving'
  import { languages } from '$lib/association'
  import { locales, type Locale } from '$lib/i18n'
  import { revealTab } from '$lib/navigation/tabMotion'
  import Icon from '$lib/Icon.svelte'
  let { data }: { data: PageData } = $props()
  let current = $state(false)
  let language = $state<Locale>('de')
  let selected = $state(0)
  let stats = $derived(data.detail)
  let draft = $derived(!!data.version && !current)
  let p = $derived(current && data.prior ? data.prior : data.content)
  let copy = $derived(localCopy(p, language))
  let name = $derived(p.name || (p.colony ? 'Mitfutter-Katze' : 'Ohne Namen'))
  let root = $derived(routePrefix())
  let publicPhoto = $derived(data.roster.find((c) => c.id === data.id)?.photo)
  let asset = $derived(current ? data.priorAsset : data.asset)
  let isPublic = $derived(!draft && !!publicPhoto)
  let photos = $derived([
    ...(isPublic || asset
      ? [
          {
            url: mediaURL(isPublic ? publicPhoto! : asset!, !isPublic),
            alt: copy.alt,
            lang: copy.language,
            label: 'Titelbild',
          },
        ]
      : []),
    ...(p.gallery ?? []).map((shot, i) => {
      const translated = copy.language !== 'de' && shot.translations?.[copy.language]
      return {
        url: isPublic ? mediaURL(publicPhoto!) + '&shot=' + (i + 1) : mediaURL(shot.asset, true),
        alt: translated || shot.alt,
        lang: translated ? copy.language : 'de',
        label: 'Foto ' + (i + 2),
      }
    }),
  ])
  let photo = $derived(photos[selected] ?? photos[0])
  let age = $derived(
    p.birth && stats
      ? Number(stats.today.slice(0, 4)) -
          Number(p.birth.slice(0, 4)) -
          Number(stats.today.slice(5) < p.birth.slice(5))
      : null,
  )
  const date = new Intl.DateTimeFormat('de-CH', { dateStyle: 'long', timeZone: 'UTC' })
  function show(live: boolean) {
    current = live
    selected = 0
  }
</script>

<svelte:head><title>{name} · {p.location} – KatzenHerz Redaktion</title></svelte:head>
<div class="dossier">
  <div class="top">
    <a href={root + '/admin/katzen'}><Icon name="left" size={18} />Alle Katzen</a>
    <a href={root + '/admin/verlauf?entity=' + data.id}
      >Versionsverlauf<Icon name="arrow" size={17} /></a
    >
  </div>
  {#if data.version && data.prior}
    <div class="switch" role="group" aria-label="Profilfassung">
      <button aria-pressed={!current} onclick={() => show(false)}>Mein Entwurf</button>
      <button aria-pressed={current} onclick={() => show(true)}>Aktuelles Profil</button>
    </div>
  {/if}
  {#key current}
    <div class="body" {@attach revealTab}>
      <div class="overview">
        <div class="portrait">
          <figure class="record" data-revision={draft ? 'draft' : 'current'}>
            {#if photo}
              {#key photo.url}<img
                  {@attach revealTab}
                  src={photo.url}
                  alt={photo.alt || name}
                  lang={photo.lang}
                />{/key}
            {:else}
              <div class="empty"><Icon name="paw" size={44} />Kein Foto hinterlegt</div>
            {/if}
          </figure>
          {#if photos.length > 1}
            <div class="rail" role="group" aria-label="Profilfotos">
              {#each photos as shot, i (shot.url)}
                <button
                  aria-label={shot.label}
                  aria-pressed={i === selected}
                  onclick={() => (selected = i)}
                  ><img src={shot.url.replace('w=1200', 'w=480')} alt="" /></button
                >
              {/each}
            </div>
          {/if}
        </div>
        <div class="identity">
          <div class="tags">
            <strong>{draft ? 'Entwurf' : p.listed ? 'Öffentlich' : 'Ausgeblendet'}</strong>
            <span>{p.available && p.listed ? 'Patenschaft möglich' : 'Keine neue Patenschaft'}</span
            >
          </div>
          <h1>
            {name}
            <IdHint value={data.id} label="Katze" /> <em>· {p.location || 'Ort offen'}</em>
          </h1>
          {#if draft}<p class="notice">
              {data.restoredFrom ? 'Wiederhergestellter Entwurf. ' : ''}{data.reviewed
                ? 'Geprüft, noch nicht veröffentlicht.'
                : 'Noch nicht freigegeben.'}
              {p.listed ? 'Für die Website vorgesehen.' : 'Soll ausgeblendet werden.'}
            </p>{/if}
          <dl>
            <div>
              <dt>Geschlecht</dt>
              <dd>{p.sex === 'w' ? 'Katze' : p.sex === 'm' ? 'Kater' : 'Unbekannt'}</dd>
            </div>
            <div>
              <dt>Geburtstag</dt>
              <dd>
                {p.birth
                  ? date.format(new Date(p.birth))
                  : 'Unbekannt'}{#if age !== null && age >= 0}
                  · {age === 0 ? 'Unter 1 Jahr' : age === 1 ? '1 Jahr' : age + ' Jahre'}{/if}
              </dd>
            </div>
            <div>
              <dt>Persönlichkeit</dt>
              <dd lang={copy.language}>{copy.personality || 'Keine Angabe'}</dd>
            </div>
            <div>
              <dt>Betreuung vor Ort</dt>
              <dd>{p.caregiver || 'Keine Angabe'}</dd>
            </div>
            <div>
              <dt>Besondere Pflege</dt>
              <dd>{p.care ? 'Ja' : 'Nein'}</dd>
            </div>
            <div>
              <dt>Mitfutter-Katze</dt>
              <dd>{p.colony ? 'Ja' : 'Nein'}</dd>
            </div>
          </dl>
        </div>
      </div>
      {#if stats}
        <dl class="activity" aria-label="Aktivität">
          {#each [[stats.readers, 'Aktive Paten'], [stats.favourites, 'Favoriten'], [stats.updates, 'Veröffentlichte Updates'], [stats.questions, 'Offene Fragen']] as item (item[1])}
            <div>
              <dt>{item[1]}</dt>
              <dd>{item[0]}</dd>
            </div>
          {/each}
        </dl>
      {/if}
      <section class="story">
        <div class="heading">
          <h2>Geschichte</h2>
          <label
            ><span>Sprache</span>
            <select bind:value={language}>
              {#each locales as lang (lang)}<option value={lang}
                  >{languages[lang]}{lang !== 'de' && !p.translations[lang]
                    ? ' · auf Deutsch'
                    : ''}</option
                >{/each}
            </select></label
          >
        </div>
        {#key language}
          <div {@attach revealTab}>
            {#if copy.language !== language}<p class="notice" role="status">
                Für diese Sprache wird die deutsche Fassung angezeigt.
              </p>{/if}
            {#if copy.headline}<h3 lang={copy.language}>{copy.headline}</h3>{/if}
            <p class="prose" lang={copy.language}>
              {copy.story || 'Noch keine Geschichte hinterlegt.'}
            </p>
            <dl>
              <div>
                <dt>Bildunterschrift</dt>
                <dd lang={copy.language}>{copy.caption || 'Keine Angabe'}</dd>
              </div>
              {#each photos as shot (shot.url)}
                <div>
                  <dt>Alternativtext · {shot.label}</dt>
                  <dd lang={shot.lang}>{shot.alt || 'Keine Angabe'}</dd>
                </div>
              {/each}
            </dl>
          </div>
        {/key}
      </section>
      <section class="publication">
        <h2>Redaktion</h2>
        <dl>
          <div>
            <dt>Bildrechte</dt>
            <dd>{p.rights ? 'Bestätigt' : 'Nicht bestätigt'}</dd>
          </div>
          <div>
            <dt>Hervorhebung</dt>
            <dd>
              {p.featured
                ? 'Rang ' + p.featured + (!p.available || !p.listed ? ' · inaktiv' : '')
                : 'Keine'}
            </dd>
          </div>
          <div>
            <dt>Sprachfassungen</dt>
            <dd>
              {locales
                .filter((l) => l === 'de' || p.translations[l])
                .map((l) => languages[l])
                .join(', ')}
            </dd>
          </div>
          {#if stats?.aliases.length}<div>
              <dt>Weitere Namen auf Instagram</dt>
              <dd>{stats.aliases.join(', ')}</dd>
            </div>{/if}
          {#if draft && stats?.updated}<div>
              <dt>Entwurf gespeichert</dt>
              <dd>{when(data.locale, stats.updated)}</dd>
            </div>{/if}
          <div>
            <dt>Letzte Veröffentlichung</dt>
            <dd>
              {stats?.published ? when(data.locale, stats.published) : 'Noch nicht veröffentlicht'}
            </dd>
          </div>
        </dl>
        {#if !draft && p.listed && stats?.published}<a href={root + '/katzen/' + data.id}
            >Öffentliches Profil ansehen <Icon name="arrow" size={17} /></a
          >{/if}
      </section>
    </div>
  {/key}
</div>

<style>
  .dossier {
    container-type: inline-size;
    overflow-wrap: anywhere;
    --pad: clamp(16px, 3cqi, 30px);
  }
  .body {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 18px;
  }
  .top,
  .heading,
  .tags,
  .rail,
  .switch,
  a {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  .top,
  .heading {
    justify-content: space-between;
    margin-bottom: 12px;
  }
  a {
    font-size: 15px;
    min-height: 44px;
    color: var(--kh-palette-berry);
    font-weight: 800;
    text-decoration: underline;
    text-underline-offset: 4px;
  }
  .switch {
    margin-bottom: 18px;
    gap: 4px;
    background: var(--kh-palette-mist);
    border-radius: 24px;
    padding: 4px;
    width: fit-content;
  }
  button {
    background: transparent;
    color: inherit;
    width: auto;
    min-height: 44px;
    padding: 8px 14px;
    font-size: 15px;
  }
  button:hover,
  button[aria-pressed='true'] {
    background: white;
    color: var(--kh-palette-berry);
  }
  .overview,
  section {
    background: var(--kh-palette-postcard);
    border-radius: 24px;
    border: 1px solid var(--kh-border-divider);
    padding: var(--pad);
    min-width: 0;
  }
  .overview {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: start;
    gap: var(--pad);
  }
  .portrait,
  .identity {
    min-width: 0;
  }
  figure {
    margin: 0;
    border-radius: 16px;
    background: var(--kh-palette-mist);
    overflow: hidden;
  }
  figure img,
  .empty {
    display: block;
    width: 100%;
    height: clamp(200px, 63cqi, 350px);
    object-fit: contain;
  }
  .empty {
    display: grid;
    place-content: center;
    justify-items: center;
    gap: 10px;
    font-weight: 750;
    color: #506659;
  }
  .rail {
    margin-top: 10px;
    gap: 6px;
  }
  .rail button {
    padding: 2px;
    border-radius: 12px;
    border: 2px solid transparent;
    flex: 0 1 17%;
    min-width: 44px;
    max-width: 62px;
  }
  .rail button[aria-pressed='true'],
  .rail button:hover {
    border-color: var(--kh-palette-rose);
  }
  .rail img {
    width: 100%;
    aspect-ratio: 1;
    object-fit: cover;
    display: block;
    border-radius: 8px;
  }
  .tags {
    font-size: 14px;
    font-weight: 700;
  }
  .tags strong {
    background: var(--kh-palette-mist);
    padding: 5px 12px;
    border-radius: 22px;
  }
  h1 {
    margin: 12px 0;
  }
  h1 em {
    font-size: 0.82em;
  }
  h2 {
    font-size: clamp(25px, 4cqi, 32px);
    margin: 0;
  }
  h3 {
    margin: 16px 0 6px;
  }
  dl,
  p {
    margin: 0;
  }
  dl:not(.activity) > div {
    display: grid;
    grid-template-columns: minmax(108px, 38%) 1fr;
    gap: 12px;
    padding: 10px 0;
    border-top: 1px solid var(--kh-border-divider);
  }
  dt {
    color: #506659;
    font-size: 15px;
  }
  dd {
    margin: 0;
    font-weight: 750;
  }
  .activity {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    background: var(--kh-palette-mist);
    border-radius: 20px;
    padding: 16px 8px;
    row-gap: 14px;
  }
  .activity div {
    display: flex;
    flex-direction: column-reverse;
    align-items: center;
    text-align: center;
    padding: 0 5px;
  }
  .activity dd {
    font: 400 32px var(--kh-family-display);
  }
  .activity div:nth-child(even) {
    border-left: 1px solid #c9d6c9;
  }
  .prose {
    white-space: pre-wrap;
    line-height: 1.75;
    max-width: 68ch;
    margin-bottom: 22px;
  }
  .notice {
    color: #506659;
    font-size: 15px;
    margin-bottom: 12px;
  }
  .heading label {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    margin: 0;
    color: var(--kh-palette-fern);
    font-size: 14px;
    font-weight: 800;
    max-width: 100%;
  }
  .heading select {
    background-color: var(--kh-palette-paper);
    border: 1px solid var(--kh-border-divider);
    border-radius: 14px;
    min-width: 0;
    width: auto;
    max-width: 100%;
    min-height: 44px;
    color: var(--kh-palette-pine);
    font-size: 16px;
    font-weight: 500;
    display: block;
    padding-block: 9px;
  }
  @container (max-width:540px) {
    .heading label {
      width: 100%;
      display: grid;
      gap: 4px;
    }
    .heading select {
      width: 100%;
    }
  }
  @container (min-width:670px) {
    .heading {
      justify-content: space-between;
      gap: var(--pad);
    }
    .overview {
      grid-template-columns: minmax(0, 40%) minmax(0, 1fr);
    }
    figure img,
    .empty {
      height: clamp(315px, 40cqi, 420px);
    }
    .activity {
      grid-template-columns: repeat(4, 1fr);
    }
    .activity div + div {
      border-left: 1px solid #c9d6c9;
    }
  }
  @container (max-width:380px) {
    .top a {
      font-size: 14px;
      gap: 4px;
    }
    dl:not(.activity) > div {
      grid-template-columns: 1fr;
      gap: 1px;
    }
    .switch button {
      padding-inline: 9px;
    }
    .activity dt {
      font-size: 14px;
    }
  }
</style>
