<script lang="ts">
  let { data } = $props()
  const root = $derived(data.prefix + '/admin/')
  const sections: Record<string, string> = {
    gedenken: 'Abschied',
    beitraege: 'Zahlungen',
    posteingang: 'Posteingang',
    entwuerfe: 'Private Entwürfe',
    katzen: 'Katzenprofile',
    instagram: 'Instagram',
    seiten: 'Webseiten',
    inhalte: 'Geschichten',
    aktionen: 'Aktionen',
  }
</script>

<h1>Was steht an?</h1>
<p>
  {data.summary.total}
  {data.summary.total === 1 ? 'offene Aufgabe' : 'offene Aufgaben'} · {data.summary.urgent} dringend
</p>
{#each data.summary.groups as group (group.area)}
  <p>{sections[group.area] ?? 'Redaktion'} · {group.count}</p>
{/each}
<p>Unter „Aufgaben“ findest du die einzelnen Schritte nach Dringlichkeit.</p>
<h2>Prüfen und vorbereiten</h2>
<p><a href={root + 'katzen/paten'}>Patenschaften nach Region</a></p>
<p><a href={root + 'beitraege'}>Zahlungen und Abweichungen</a></p>
<p><a href={root + 'beitraege/jahresabschluss'}>Spendenbescheinigungen</a></p>
<p><a href={root + 'uebernahme?verwaltung=1'}>Einladungen prüfen</a></p>
