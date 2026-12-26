<script lang="ts">
  import IdHint from '$lib/components/common/IdHint.svelte'
  import { assistantName } from '$lib/kai/workspace'
  import EditorialReview from '$lib/components/editorial/EditorialReview.svelte'
  import { page } from '$app/state'
  import PreviewFrame from '$lib/components/editorial/PreviewFrame.svelte'
  import FinalReview from '$lib/components/editorial/FinalReview.svelte'
  import WritingHelp from '$lib/components/editorial/WritingHelp.svelte'
  import { fromAction } from 'svelte/attachments'
  import { keyboard } from '$lib/navigation/keyboard'
  import { install } from '$lib/navigation/install'
  import { association, sections, languages } from '$lib/association'
  import { locales } from '$lib/i18n'
  import PageIntro from '$lib/components/common/PageIntro.svelte'
  import Association from '$lib/components/public/Association.svelte'
  import { when } from '$lib/giving'
  let { data, form } = $props()
  const labels = $derived(
    data.section === 'helfen'
      ? [
          'Titel',
          'Einleitung',
          'Frage zur Wirkung der Unterstützung',
          'Antwort zur Wirkung der Unterstützung',
        ]
      : ['Titel', 'Einleitung', 'Zwischentitel', 'Text'],
  )
  let base = $derived(data.prefix + '/admin/seiten/')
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
    <a
      target="_blank"
      rel="noopener"
      href={'/' + lang + (data.section === 'arbeit' ? '#arbeit' : '/' + data.section)}
      >Veröffentlichte Seite ansehen</a
    >
  </section>
  <p>
    Zum Ändern „{assistantName}“ öffnen und „Hier weiterarbeiten“ wählen. Erst deine Freigabe
    ersetzt den öffentlichen Text.
  </p>{:else}
  <div class="finance">
    <a href={data.prefix || '/'} data-sveltekit-reload>{install[data.locale].site} →</a>
    <h1>{association.de.nav[data.section]} bearbeiten</h1>
    <details>
      <summary>Andere Webseite wählen</summary>
      <nav aria-label="Vereinsseiten">
        {#each sections as key (key)}
          <a href={base + key} aria-current={key === data.section ? 'page' : undefined}
            >{association.de.nav[key]}</a
          >
        {/each}
      </nav>
    </details>
    <p>
      Quelle · <a
        target="_blank"
        rel="noopener"
        href={'/' + lang + (data.section === 'arbeit' ? '#arbeit' : '/' + data.section)}
        >/{lang}{data.section === 'arbeit' ? '#arbeit' : '/' + data.section}</a
      >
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
                : 'Entwurf'}<IdHint value={item.version} label="Version" /></strong
            >
            {#each item.fields as value, i (i)}<p>{value}</p>{/each}
          </article>
        {/each}
      </details>
    {/if}
    {#if draft}
      <div class="reply">
        <strong>Deine Änderung</strong>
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
        <strong>Seitentext · {languages[lang]}</strong>
        <small
          >Ich übernehme deine Eingaben direkt. Bis zur Prüfung der Übersetzungen gilt das deutsche
          Original. Prüfe alle Übersetzungen.</small
        >
        <input type="hidden" name="version" value={data.head} />
        <input type="hidden" name="language" value={lang} />
        {#if !copy[lang]}<p>Deutsches Original · Bitte alle Felder übersetzen.</p>{/if}
        {#each fields as value, i (i)}
          <label
            >{labels[i]}<textarea
              name={'field' + i}
              {lang}
              value={data.targeted ? (copy.pending?.[lang]?.values[i] ?? value) : value}
              required
              rows={i % 2 ? 4 : 2}
              maxlength={i % 2 ? 2000 : 120}
            ></textarea></label
          >
        {/each}
        {#if lang === 'de'}
          <div hidden>
            {#each locales.filter((l) => l !== 'de') as l (l)}
              {#each fields.keys() as i (i)}
                <label
                  >{labels[i]}<textarea
                    name={l + '-field' + i}
                    lang={l}
                    value={copy[l]?.[i] ?? ''}
                    maxlength={i % 2 ? 2000 : 120}
                    rows={i % 2 ? 4 : 2}
                  ></textarea></label
                >
              {/each}
            {/each}
          </div>
        {/if}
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
          <EditorialReview
            standalone={data.section !== 'arbeit'}
            kind="page"
            content={copy}
            prior={data.live}
          />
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
        <button name="confirm" value="yes">Seite veröffentlichen</button>
      </form></FinalReview
    >
  {/if}
{/if}

<style>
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
    margin: 24px 0;
  }
</style>
