<script lang="ts">
  import Icon from '$lib/Icon.svelte'
  let { data, form } = $props()
  let selected = $state('')
  let active = $derived(data.drafts.find((d) => d.id === selected) ?? data.drafts[0])
  let tasks = $derived('/' + data.locale + '/admin/entwuerfe')
</script>

<div class="workspace">
  <aside>
    <h2>Aufgaben</h2>
    {#each data.drafts as item (item.id)}
      <button
        class="task"
        aria-pressed={active?.id === item.id}
        onclick={() => (selected = item.id)}
      >
        {#if item.image}<img src={'/api/updates/' + item.id + '?preview=1'} alt="" />{/if}
        <span
          ><strong>{item.name ?? 'Mitfutter-Katze'}</strong><br />{item.location} · {item.personal
            ? 'Persönlich'
            : 'Privates Update'}</span
        >
      </button>
    {/each}
    <a class="all" href={tasks}>Alle Aufgaben →</a>

    <a href={'/' + data.locale + '/admin/katzen'}>Katzen verwalten →</a>
  </aside>
  <div class="stream">
    <div class="greeting">
      <span><Icon name="paw" size={26} /></span>
      <div>
        <h1>Hallo!</h1>
        Posteingang · {data.open} offen · Gedenkfälle · {data.cases.length}
      </div>
    </div>
    {#if active}
      <article class="paper draft">
        <div>
          <strong>Entwurf · {active.name ?? 'Mitfutter-Katze'}</strong>
          <small>{active.personal ? 'Persönlich' : 'Für Paten'}</small>
        </div>
        <div class="summary">
          {#if active.image}<img
              src={'/api/updates/' + active.id + '?preview=1'}
              alt={active.alt}
            />{/if}
          <p>{active.story}</p>
        </div>
        <div>
          <span>{active.location} · {active.id.slice(-8)}</span>
          <a class="action" href={tasks + '/' + active.id + '?step=review'}>Prüfen →</a>
        </div>
      </article>
    {/if}
    <section class="paper">
      <h2>Redaktion</h2>
      <a class="action" href={data.chat ?? '/' + data.locale + '/admin/seiten/verein'}
        >Vereinsseiten im Chat →</a
      >
      <a href={'/' + data.locale + '/admin/inhalte'}>Website &amp; Sprachen →</a>
      <a href={'/' + data.locale + '/admin/beitraege'}>Beiträge &amp; Zahlungen →</a>
      <a href={'/' + data.locale + '/admin/aktionen'}>Spendenaktionen →</a>
      <a href={'/' + data.locale + '/admin/verlauf'}>Verlauf der Redaktion →</a>
      <a href={'/' + data.locale + '/admin/entwuerfe'}>Private Neuigkeiten →</a>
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
      {#if form}<p role="status">
          {form.approved ? 'Freigabe erteilt' : 'Anfrage prüfen und erneut anmelden'}
        </p>{/if}
    </section>
  </div>
</div>

<style>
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
    background: var(--kh-surface-highlight);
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
    margin: auto;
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
    aside:has(.task) :is(.task, h2) {
      display: none;
    }
    aside:has(.task) {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
    }
    aside h2 {
      font-size: 24px;
    }
  }
</style>
