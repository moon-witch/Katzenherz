<script lang="ts">
  import { money } from '$lib/giving'
  let { data } = $props()
</script>

<div class="finance">
  <h1>Beiträge &amp; <em>Zahlungen</em></h1>
  <p>Lokale Simulation · Nur Redaktion</p>
  <form method="get">
    <label>Referenz suchen<input type="search" name="q" value={data.query} /></label><button
      >Suchen</button
    >
  </form>
  {#each data.unmatched as item (item)}<p role="alert">Nicht zugeordnet · {item.intent}</p>{/each}
  {#each data.items as item (item)}<p class="paper">
      <a href={'/' + data.locale + '/admin/beitraege/' + item.id}>{item.reference ?? item.id} →</a
      ><br />
      {item.method} · {money(data.locale, item.rappen)} · {item.status} · {item.result}
    </p>{/each}
</div>
