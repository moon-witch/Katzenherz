<script lang="ts">
  import TaskChat from '$lib/TaskChat.svelte'
  import Icon from '$lib/Icon.svelte'
  let { data, form } = $props()
  let offline = $state(typeof navigator !== 'undefined' && !navigator.onLine)
  let panel: HTMLElement
  let selected = $state('')
  let active = $derived(data.drafts.find((d) => d.id === selected) ?? data.drafts[0])
  let tasks = $derived('/' + data.locale + '/admin/entwuerfe')
</script>

<svelte:window onoffline={() => (offline = true)} ononline={() => (offline = false)} />
<div class="workspace">
  {#snippet list()}
    <h2>Aufgaben</h2>
    {#each data.drafts as item (item.id)}
      <button
        class="task"
        aria-pressed={active?.id === item.id}
        onclick={() => {
          selected = item.id
          panel.hidePopover()
        }}
      >
        {#if item.image}<img
            src={'/api/updates/' + item.id + '?preview=1&v=' + item.version}
            alt=""
          />{/if}
        <span
          ><strong>{item.name ?? 'Mitfutter-Katze'}</strong><br />{item.location} · {item.personal
            ? 'Persönlich'
            : 'Privates Update'} · {item.id.slice(-8)}</span
        >
      </button>
    {/each}
    <a class="all" href={tasks}>Alle Aufgaben →</a>

    <a class="manage" href={'/' + data.locale + '/admin/katzen'}>Katzen verwalten →</a>
  {/snippet}
  <aside>{@render list()}</aside>
  <div bind:this={panel} id="task-list" popover="auto">{@render list()}</div>

  <div class="stream">
    <div class={{ conversation: !!active }}>
      <div class="greeting">
        <span><Icon name="paw" size={26} /></span>
        <div>
          <h1>Hallo!</h1>
          {#if active}{data.total === 1 ? 'Ein Entwurf wartet' : data.total + ' Entwürfe warten'} auf
            deine Prüfung.{:else}Posteingang · {data.open} offen · Gedenkfälle · {data.cases
              .length}{/if}
          {#if offline}<p role="status">Offline · Speichern pausiert</p>{/if}
        </div>
      </div>
      {#if active}
        {#if active.notes.length}<p class="first">{active.notes[0].body}</p>{/if}
        <article class="paper draft">
          <div>
            <strong>Entwurf · {active.name ?? 'Mitfutter-Katze'}</strong>
            <small
              ><Icon name="lock" size={14} />{active.personal ? 'Persönlich' : 'Für Paten'}</small
            >
          </div>
          <div class="summary">
            {#if active.image}<img
                src={'/api/updates/' + active.id + '?preview=1&v=' + active.version}
                alt={active.alt}
              />{/if}
            <p>{active.story.length > 320 ? active.story.slice(0, 320) + '…' : active.story}</p>
          </div>
          <div>
            <span>{active.location} · {active.id.slice(-8)} {active.video ? '· Video' : ''}</span>
            <a href={tasks + '/' + active.id}>Bearbeiten</a>
            <a class="action" href={tasks + '/' + active.id + '?step=review'}>Prüfen →</a>
          </div>
        </article>
        {#each data.drafts as task (task.id)}
          <div class="thread" hidden={task.id !== active.id}>
            <TaskChat
              task={{ ...task, notes: task.notes.slice(1) }}
              writing={data.writing}
              {offline}
              edit={tasks + '/' + task.id}
            />
          </div>
        {/each}
      {:else}
        <p>Wähle eine Katze und speichere eine erste Nachricht, um den Chat zu beginnen.</p>
      {/if}
    </div>
    <section class="paper">
      <h2>Redaktion</h2>
      <a href={'/' + data.locale + '/admin/instagram'}>Instagram →</a>
      <a href={'/' + data.locale + '/admin/offline'}>Arbeiten ohne Verbindung →</a>
      <a class="action" href={'/' + data.locale + '/admin/seiten/verein'}>Vereinsseiten im Chat →</a
      >
      <a href={'/' + data.locale + '/admin/inhalte'}>Website &amp; Sprachen →</a>
      <a href={'/' + data.locale + '/admin/beitraege'}>Beiträge &amp; Zahlungen →</a>
      <a href={'/' + data.locale + '/admin/aktionen'}>Spendenaktionen →</a>
      <a href={'/' + data.locale + '/admin/verlauf'}>Verlauf der Redaktion →</a>
      <a href={'/' + data.locale + '/admin/entwuerfe'}>Foto oder Video für Paten →</a>
      <a href={'/' + data.locale + '/admin/posteingang'}>Posteingang · {data.open} offen →</a>
    </section>
    {#if data.cases.length}<h2>Private Gedenkfälle</h2>
      {#each data.cases as item (item.animal)}
        {#if item.urgent}<p role="alert">Kündigung prüfen · {item.name} · {item.location}</p>{/if}
        <a class="paper" href={'/' + data.locale + '/admin/gedenken/' + item.animal}
          >{item.name || 'Mitfutter-Katze'} · {item.location} · {item.animal.slice(-8)} · {item.ready
            ? 'Aufgaben abgeschlossen'
            : 'In Bearbeitung'} →</a
        >
      {/each}{/if}
    <section class="paper">
      <h2>Zweites Gerät einrichten</h2>
      <p>
        Nur die Anfrage vom eigenen zweiten Gerät nach der Anmeldung bestätigen. Die Freigabe gilt
        fünf Minuten.
      </p>
      <form method="POST" action="?/approve">
        <label>Anfrage vom zweiten Gerät<input name="session" required /></label>
        <button>Registrierung erlauben</button>
      </form>
      {#if form && 'approved' in form}<p role="status">
          {form.approved ? 'Freigabe erteilt' : 'Anfrage prüfen und erneut anmelden'}
        </p>{/if}
    </section>
  </div>
</div>

<style>
  .conversation {
    display: flex;
    flex-direction: column;
  }
  .conversation {
    min-height: calc(100dvh - var(--kh-layout-header) - 30px);
  }
  .thread:not([hidden]) {
    display: contents;
  }
  .first {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    border-radius: 20px 20px 3px 20px;
    padding: 14px 20px;
    margin: 0 0 22px auto;
    background: var(--kh-surface-feature);
    width: fit-content;
    max-width: 76%;
  }
  #task-list {
    border: 1px solid var(--kh-border-panel);
    color: inherit;
    background: var(--kh-surface-canvas);
    width: min(94%, 500px);
    border-radius: 20px;
    padding: 20px;
    max-height: 80dvh;
  }
  #task-list::backdrop {
    background: var(--kh-surface-backdrop);
  }
  .workspace {
    display: grid;
    grid-template-columns: 26% minmax(0, 1fr);
  }
  aside {
    border-right: 1px solid var(--kh-border-divider);
    padding-right: 12%;
  }
  aside a {
    display: flex;
    padding: 14px 18px;
    border-radius: 16px;
    background: white;
    border: 1px solid var(--kh-border-panel);
  }
  .task,
  .draft div {
    display: flex;
    align-items: center;
    gap: 14px;
    justify-content: space-between;
  }
  .task {
    justify-content: flex-start;
    margin: 10px 0;
    width: 100%;
    text-align: left;
    font-size: 14px;
    font-weight: 500;
    padding: 10px;
    background: white;
    color: inherit;
    border: 1px solid var(--kh-border-panel);
    border-radius: 16px;
  }
  .task[aria-pressed='true'],
  .task:hover {
    background: var(--kh-surface-selected);
    border-color: var(--kh-text-accent);
  }
  .task img {
    width: 54px;
    height: 54px;
    border-radius: 50%;
    object-fit: cover;
  }
  aside .all {
    color: var(--kh-text-accent);
    background: none;
    border: 0;
  }
  .draft div {
    flex-wrap: wrap;
  }
  .draft small {
    background: var(--kh-surface-private);
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 4px 10px;
    border-radius: 14px;
  }
  .draft .summary {
    margin: 24px 0;
    justify-content: start;
    gap: 6%;
  }
  .summary img {
    width: 40%;
    aspect-ratio: 1.35;
    object-fit: cover;
    border: 7px solid white;
    box-shadow: 0 6px 16px #39230820;
    transform: rotate(-4deg);
  }
  .summary p {
    flex: 1;
    overflow-wrap: anywhere;
    white-space: pre-line;
  }
  .draft .action {
    width: auto;
    padding-inline: 24px;
  }
  aside a:hover {
    background: var(--kh-surface-selected);
  }
  .stream {
    width: min(92%, 750px);
    margin: 0 auto;
  }
  .greeting {
    display: flex;
    align-items: center;
    gap: 18px;
    margin-bottom: 28px;
  }
  .greeting span {
    display: grid;
    place-items: center;
    background: var(--kh-surface-highlight);
    color: var(--kh-text-accent);
    border-radius: 50%;
    width: 54px;
    height: 54px;
    flex: none;
  }
  h1 {
    font-size: 42px;
    margin: 0 0 6px;
  }
  .paper {
    max-width: 650px;
    padding: 22px;
    margin-bottom: 22px;
  }
  a {
    margin-top: 10px;
  }
  section a {
    display: flex;
    justify-content: space-between;
    color: var(--kh-text-accent);
    border-bottom: 1px solid var(--kh-border-divider);
  }
  section .action {
    color: white;
    justify-content: center;
  }
  @media (max-width: 1020px) {
    .workspace {
      display: flex;
      flex-direction: column;
    }
    .stream {
      width: 100%;
      margin: 0 auto;
    }
    .paper {
      padding: 16px;
    }
    aside {
      padding: 0 0 16px;
      border: 0;
    }
    .summary img {
      width: 100%;
      transform: none;
      border: none;
      box-shadow: none;
      border-radius: 12px;
    }
    .draft .summary {
      display: block;
    }
    aside:has(.task) {
      display: none;
    }
    .greeting {
      align-items: flex-start;
      gap: 10px;
      margin-bottom: 16px;
    }
    .greeting span {
      height: 42px;
      width: 42px;
    }
    h1 {
      font-size: 31px;
    }
    .conversation {
      min-height: calc(100dvh - var(--kh-layout-header-tablet) - 30px);
      font-size: 15px;
    }
    .first {
      max-width: 88%;
      padding: 12px 14px;
      margin-bottom: 16px;
    }
    .draft .summary {
      margin: 10px 0;
    }
    .draft .summary img {
      aspect-ratio: 2.35;
      object-position: 50% 26%;
    }
    .draft .action {
      padding: 8px 15px;
      min-height: 44px;
    }
    .draft div {
      gap: 6px;
    }
    .draft div:last-child {
      font-size: 13px;
    }
  }
  @media (max-width: 760px) {
    .conversation {
      min-height: calc(100dvh - var(--kh-layout-header-phone) - 22px);
    }
  }
</style>
