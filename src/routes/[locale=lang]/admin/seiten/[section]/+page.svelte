<script lang="ts">
  import { page } from '$app/state'
  import PreviewFrame from '$lib/PreviewFrame.svelte'
  import FinalReview from '$lib/FinalReview.svelte'
  import WritingHelp from '$lib/WritingHelp.svelte'
  import { fromAction } from 'svelte/attachments'
  import { keyboard } from '$lib/keyboard'
  import { install } from '$lib/install'
  import { association, sections, languages } from '$lib/association'
  import { locales } from '$lib/i18n'
  import PageIntro from '$lib/PageIntro.svelte'
  import Association from '$lib/Association.svelte'
  import { when } from '$lib/giving'
  let { data, form } = $props()
  const labels = ['Titel', 'Einleitung', 'Zwischentitel', 'Text']
  let base = $derived('/' + data.locale + '/admin/seiten/')
  let draft = $derived(data.draft)
  let copy = $derived(draft?.content ?? data.live)
  let lang = $derived(data.lang)
  let fields = $derived(copy[lang] ?? copy.de)
  let live = $derived(data.live[lang] ?? data.live.de)
  let language = $derived(copy[lang] ? lang : 'de')
</script>

{#if !data.assistant && page.url.searchParams.has('vorschau')}<PreviewFrame version={draft?.version}
    >{#if data.section === 'kontakt' || data.section === 'aktuelles'}<PageIntro
        {fields}
        {language}
        locale={lang}
      />{:else}<Association
        section={data.section}
        locale={lang}
        revision={{ fields, language }}
      />{/if}</PreviewFrame
  >{:else if !data.assistant}<h1>Texte der <em>Webseiten</em></h1>
  <p>
    Hier findest du die festen Texte des Vereins und ihre Übersetzungen. Einzelne Beiträge unter
    „Aktuelles“ bearbeitest du unter „Geschichten“.
  </p>
  <nav aria-label="Vereinsseiten">
    {#each sections as key (key)}<a
        href={base + key + '?lang=' + lang}
        aria-current={key === data.section ? 'page' : undefined}>{association.de.nav[key]}</a
      >{/each}
  </nav>
  <section class="paper">
    <strong>{association.de.nav[data.section]} · {draft ? 'Privater Entwurf' : 'Öffentlich'}</strong
    >
    <nav aria-label="Sprachen">
      {#each locales as l (l)}<a
          href={base + data.section + '?lang=' + l}
          aria-current={l === lang ? 'true' : undefined}>{languages[l]}</a
        >{/each}
    </nav>
    {#if language !== lang}<p>Deutscher Originaltext · Übersetzung fehlt</p>{/if}
    <h2 lang={language}>{fields[0]}</h2>
    {#each fields.slice(1) as field, i (i)}<p lang={language}>{field}</p>{/each}
    <a href={'/' + lang + (data.section === 'arbeit' ? '#arbeit' : '/' + data.section)}
      >Veröffentlichte Seite ansehen</a
    >
  </section>
  <p>
    Zum Ändern „Chat“ öffnen und „Hier weiterarbeiten“ wählen. Erst deine Freigabe ersetzt den
    öffentlichen Text.
  </p>{:else}
  <div class="finance">
    <div class="switch">
      <a href={'/' + data.locale + '/admin'}>← Redaktion</a>
      <a href={'/' + data.locale} data-sveltekit-reload>{install[data.locale].site} →</a>
    </div>
    <a class="action" href={'/' + data.locale + '/admin/entwuerfe'}>Foto oder Video für Paten →</a>
    <h1>Vereinsseiten im <em>Chat</em></h1>
    <nav aria-label="Vereinsseiten">
      {#each sections as key (key)}
        <a href={base + key} aria-current={key === data.section ? 'page' : undefined}
          >{association.de.nav[key]}</a
        >
      {/each}
    </nav>
    <h2>{association.de.nav[data.section]} · Öffentlich</h2>
    <p>
      Quelle · <a href={'/' + lang + (data.section === 'arbeit' ? '#arbeit' : '/' + data.section)}
        >/{lang}{data.section === 'arbeit' ? '#arbeit' : '/' + data.section}</a
      >
      · {data.base?.slice(-8) ?? 'Startfassung'}
    </p>
    {#if form}<p role="alert">{form.problem}</p>{/if}
    <nav aria-label="Sprachen">
      {#each locales as l (l)}<a
          href={base + data.section + '?lang=' + l}
          aria-current={l === lang ? 'true' : undefined}>{languages[l]}</a
        >{/each}
    </nav>
    {#if data.history.length}
      <details>
        <summary>Gespräch und Veröffentlichungen</summary>
        {#each data.history as item (item.version)}
          <article lang={item.language}>
            <strong
              >{item.author} · {languages[item.language]} · {item.published
                ? when(data.locale, item.published)
                : 'Entwurf'} · {item.version.slice(-8)}</strong
            >
            {#each item.fields as value, i (i)}<p>{value}</p>{/each}
          </article>
        {/each}
      </details>
    {/if}
    {#if draft}
      <div class="reply">
        <strong>Deine Änderung · {draft.version.slice(-8)}</strong>
        {#each fields as value, i (i)}
          {#if live[i] !== value}<p>{labels[i]} · <del>{live[i]}</del> → <ins>{value}</ins></p>{/if}
        {/each}
        <p>
          Der Entwurf ist privat. Prüfe jede Sprache und die Vorschau. Erst deine Veröffentlichung
          ändert die Seite.
        </p>
      </div>
    {/if}
    {#key data.head + lang + data.section}
      <form method="POST" {@attach fromAction(keyboard)} action="?/propose" class="paper">
        <strong>Welchen Wortlaut soll ich für {languages[lang]} übernehmen?</strong>
        <small
          >Ich übernehme deine Eingaben direkt. Änderungen am deutschen Original setzen die
          Übersetzungen zurück.</small
        >
        <input type="hidden" name="version" value={data.head} />
        <input type="hidden" name="language" value={lang} />
        {#if !copy[lang]}<p>Deutsches Original · Bitte alle Felder übersetzen.</p>{/if}
        {#each fields as value, i (i)}
          <label
            >{labels[i]}<textarea
              name={'field' + i}
              {lang}
              {value}
              required
              rows={i % 2 ? 4 : 2}
              maxlength={i % 2 ? 2000 : 120}
            ></textarea></label
          >
        {/each}
        <WritingHelp
          enabled={data.writing}
          section={data.section}
          language={lang}
          version={data.head}
        />
        <button>Als Entwurf senden</button>
      </form>
    {/key}
    {#if draft}
      <form method="POST" action="?/discard">
        <input type="hidden" name="version" value={data.head} />
        <button class="discard">Entwurf verwerfen</button>
      </form>
      {#if !draft.approval}
        <form method="POST" action="?/review" class="paper">
          <h2>Prüfung</h2>
          <input type="hidden" name="version" value={data.head} />
          {#each locales as l (l)}
            <details>
              <summary>{languages[l]} · {copy[l] ? 'Text prüfen' : 'Deutsches Original'}</summary>
              {#each copy[l] ?? copy.de as line, i (i)}<p lang={copy[l] ? l : 'de'}>
                  {line}
                </p>{/each}
            </details>
            <label class="choice"
              ><input
                required
                type="checkbox"
                name={l}
                value={copy[l] ? 'reviewed' : 'fallback'}
              />{languages[l]} · {copy[l] ? 'Text geprüft' : 'Deutsches Original zulassen'}</label
            >
          {/each}
          <label class="choice"
            ><input required type="checkbox" name="public" value="yes" />Quelle, Rechte und
            öffentliche Sichtbarkeit geprüft</label
          >
          <button>Zur Vorschau</button>
        </form>
      {/if}
    {/if}
  </div>
  {#if draft?.approval}
    <section class="paper">
      <h2>Vorschau · {languages[lang]}</h2>
      {#if data.section === 'kontakt' || data.section === 'aktuelles'}
        <PageIntro {fields} {language} locale={lang} />
      {:else}
        <Association section={data.section} locale={lang} revision={{ fields, language }} />
      {/if}
    </section>
    <FinalReview subject={association.de.nav[data.section]} placement="Öffentliche Vereinsseite"
      ><form class="finance" method="POST" action="?/publish">
        <input type="hidden" name="version" value={data.head} />
        <input type="hidden" name="approval" value={draft.approval} />
        <label class="choice"
          ><input type="checkbox" name="confirm" required value="yes" />Vorschau und Ziel geprüft</label
        >
        <button>Seite veröffentlichen</button>
      </form></FinalReview
    >
  {/if}
{/if}

<style>
  .switch {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
  }
  nav {
    display: flex;
    gap: 6px 16px;
    flex-wrap: wrap;
  }
  [aria-current] {
    text-decoration: underline;
    text-underline-offset: 5px;
  }
  textarea {
    width: 100%;
    padding: 12px;
    font: inherit;
    color: inherit;
    border: 1px solid var(--kh-palette-fern);
    border-radius: 12px;
    resize: vertical;
  }
  summary {
    display: list-item;
    padding: 12px 0;
  }
  .reply {
    margin: 18px 0;
    background: var(--kh-palette-cream);
    border-radius: 20px;
    padding: 20px;
  }
  ins {
    font-weight: 800;
  }
  button.discard {
    background: transparent;
    color: var(--kh-palette-rose);
  }
  section {
    margin: 24px auto;
  }
</style>
