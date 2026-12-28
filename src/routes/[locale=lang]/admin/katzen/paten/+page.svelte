<script lang="ts">
  let { data } = $props()
  const root = $derived(data.prefix + '/admin/katzen/')
  function link(region: string, offset = 0) {
    return (
      root +
      'paten?region=' +
      region +
      '&below=' +
      data.below +
      '&offset=' +
      offset +
      (data.kai ? '&kai=1' : '')
    )
  }
</script>

<h1>Patenschaften · {data.region === 'crete' ? 'Kreta' : 'Athen'}</h1>
<p>
  {#if data.below === 1}Öffentliche Profile ohne aktive Patenschaft.
  {:else}Öffentliche Profile mit weniger als {data.below} aktiven Patinnen und Paten. Jede Person zählt
    pro Katze einmal.{/if}
</p>
<p><a href={link('crete')}>Kreta</a> · <a href={link('athens')}>Athen</a></p>
<div class="paper">
  {#each data.cats as cat (cat.id)}
    <p>
      <a href={root + cat.id}>{cat.name} · {cat.location}</a>
      {#if data.below !== 1}
        · {cat.active} aktiv ·
        <a href={root + 'paten/details?animal=' + cat.id}>Patenschaften ansehen</a> ·
        <a href={root + 'paten/nachricht?animal=' + cat.id + (data.kai ? '&kai=1' : '')}
          >Dank vorbereiten</a
        >
      {/if}
    </p>
  {:else}
    <p>Keine passenden Profile.</p>
  {/each}
</div>
{#if data.offset > 0}<a href={link(data.region, Math.max(0, data.offset - 25))}>← Zurück</a>{/if}
{#if data.more}<a href={link(data.region, data.offset + 25)}>Weitere Katzen →</a>{/if}
