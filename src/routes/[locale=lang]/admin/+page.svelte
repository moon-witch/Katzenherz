<script lang="ts">
  import Icon from '$lib/Icon.svelte'
  let { data, form } = $props()
</script>

<div class="workspace">
  <aside>
    <h2>Aufgaben</h2>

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
    aside h2 {
      font-size: 24px;
    }
  }
</style>
