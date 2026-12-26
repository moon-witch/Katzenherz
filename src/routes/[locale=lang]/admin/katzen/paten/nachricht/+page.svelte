<script lang="ts">
  import IdHint from '$lib/components/common/IdHint.svelte'
  let { data } = $props()
  const p = $derived(data.preview)
</script>

<h1>Persönlicher Dank</h1>
{#if p}
  <h2>{p.name} · {p.location}</h2>
  <p>
    {p.active} aktive und {p.past} ehemalige Patinnen und Paten. Wer erneut unterstützt, zählt nur als
    aktiv.
  </p>
  <label
    >Nachricht als Vorlage<textarea rows="12" maxlength="4000" value={p.draft}></textarea></label
  >
  <p>
    Nur Vorschau. Kopiere deinen Text vor dem Schliessen. Hier wird nichts gespeichert oder
    verschickt.
  </p>
{:else}
  <p>Für welche Katze möchtest du die Nachricht vorbereiten?</p>
  {#each data.choices as c (c.id)}
    <p>
      <a
        href={data.prefix +
          '/admin/katzen/paten/nachricht?animal=' +
          c.id +
          (data.kai ? '&kai=1' : '')}>{c.name} · {c.location}</a
      >
      <IdHint value={c.id} label="Katze" />
    </p>
  {:else}<p>Kein passendes Profil. Prüfe bitte den Namen.</p>{/each}
{/if}
