<script lang="ts">
  let { data, form } = $props()
</script>

<h1>Redaktion</h1>
<a href={'/' + data.locale}>Zur Website →</a>
<a class="action" href={'/' + data.locale + '/admin/katzen'}>Katzen verwalten →</a>
<a href={data.chat ?? '/' + data.locale + '/admin/seiten/verein'}>Vereinsseiten im Chat →</a>
<a href={'/' + data.locale + '/admin/inhalte'}>Website &amp; Sprachen →</a>
<a href={'/' + data.locale + '/admin/beitraege'}>Beiträge &amp; Zahlungen →</a>
<a href={'/' + data.locale + '/admin/aktionen'}>Spendenaktionen →</a>
<a href={'/' + data.locale + '/admin/verlauf'}>Verlauf der Redaktion →</a>
<a class="action" href={'/' + data.locale + '/admin/entwuerfe'}>Private Neuigkeiten →</a>
<a href={'/' + data.locale + '/admin/posteingang'}>Posteingang · {data.open} offen →</a>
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
    Nur die Anfrage vom eigenen zweiten Gerät nach der Anmeldung bestätigen. Die Freigabe gilt fünf
    Minuten.
  </p>
  <form method="POST" action="?/approve">
    <label>Anfrage vom zweiten Gerät<input name="session" required /></label>
    <button>Registrierung erlauben</button>
  </form>
  {#if form}<p role="status">
      {form.approved ? 'Freigabe erteilt' : 'Anfrage prüfen und erneut anmelden'}
    </p>{/if}
</section>
