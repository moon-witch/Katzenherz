<script lang="ts">
  let { data, form } = $props()
</script>

<h1>Redaktion</h1>
<a href={'/' + data.locale}>Zur Website →</a>
<a class="action" href={'/' + data.locale + '/admin/katzen'}>Katzen verwalten →</a>
<a href={'/' + data.locale + '/admin/beitraege'}>Beiträge &amp; Zahlungen →</a>
<a class="action" href={'/' + data.locale + '/admin/entwuerfe'}>Private Neuigkeiten →</a>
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
