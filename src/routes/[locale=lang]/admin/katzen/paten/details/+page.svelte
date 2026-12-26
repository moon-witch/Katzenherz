<script lang="ts">
  import { money } from '$lib/giving'
  let { data } = $props()
  const root = $derived(data.prefix + '/admin/')
  const link = $derived(root + 'katzen/paten/details?animal=' + data.cat.id + '&offset=')
  const kinds = { monthly: 'Monatlich', direct: 'Überweisung', gift: 'Geschenk' }
</script>

<h1>{data.cat.name} · {data.cat.location}</h1>
<p>{data.list.active} aktive und {data.list.past} ehemalige Patinnen und Paten</p>
<p>
  <a href={root + 'katzen/' + data.cat.id}>{data.cat.draft ? 'Zum Entwurf' : 'Zum Profil'}</a> ·
  <a href={root + 'gedenken/' + data.cat.id}>Abschied vorbereiten</a>
</p>
{#each data.list.items as row (row.relationship)}
  <div class="paper">
    <a href={link + data.offset + '&relationship=' + row.relationship}
      >{kinds[row.kind]} · {row.relationship.slice(-8)}</a
    >
    <p>{row.active ? 'Unterstützt diese Katze aktuell' : 'Frühere Unterstützung'}</p>
    {#if data.detail && data.relationship === row.relationship}
      {#if data.detail.amount !== null}<p>
          {data.detail.kind === 'gift' ? 'Gesamtbetrag' : 'Beitrag'} · {money(
            data.locale,
            data.detail.amount,
          )}
        </p>{/if}
      {#if data.detail.order}<a href={root + 'beitraege/' + data.detail.order}>Zahlungen prüfen</a
        >{/if}
    {/if}
  </div>
{/each}
{#if data.offset > 0}<a href={link + Math.max(0, data.offset - 25)}>← Zurück</a>{/if}
{#if data.list.more}<a href={link + (data.offset + 25)}>Weitere Patenschaften →</a>{/if}
