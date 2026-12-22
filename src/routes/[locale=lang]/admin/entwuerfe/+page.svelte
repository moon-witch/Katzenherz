<script lang="ts">
  import { when } from '$lib/giving'
  let { data } = $props()
  let base = $derived('/' + data.locale + '/admin/entwuerfe/')
  let query = $state('')
  let matches = $derived(
    data.animals.filter((c) =>
      [c.name ?? 'Mitfutter-Katze', c.location, c.id.slice(-8)]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
    ),
  )
</script>

<div class="finance">
  <a href={'/' + data.locale + '/admin'}>← Redaktion</a>
  <h1>Deine <em>Entwürfe</em></h1>
  <p>Private Neuigkeiten, Fotos und Videos für Paten.</p>
  {#if data.drafts.length}<section class="paper">
      {#each data.drafts as item (item.id)}
        <a
          class="paper"
          href={!data.assistant || item.published
            ? base + item.id
            : '/' + data.locale + '/admin?task=' + item.id}
        >
          {#if item.image}<img
              src={'/api/updates/' + item.id + '?preview=1'}
              alt=""
              loading="lazy"
            />{/if}
          <div>
            <strong
              >{item.name ?? 'Mitfutter-Katze'} · {item.location} · {item.personal
                ? 'Persönlich'
                : 'Für Paten'}</strong
            >
            <small
              >{item.published ? 'Veröffentlicht' : 'Entwurf'} · {when(
                data.locale,
                item.published ?? item.created,
              )} · {item.media} Medien · {item.id.slice(-8)}</small
            >
          </div>
          <span>{!data.assistant || item.published ? 'Ansehen' : 'Fortsetzen'} →</span></a
        >
      {/each}
    </section>{/if}
  {#if data.assistant}<h2>Neue Nachricht</h2>
    <p>Welche Katze meinst du? Prüfe den Ort und die Kennung vor dem Schreiben.</p>
    <label>Katze, Ort oder Kennung<input type="search" bind:value={query} /></label>
    <p role="status">{matches.length} Treffer</p>
    {#each matches as cat (cat.id)}
      {#if cat.active}
        <a class="paper" href={base + 'neu?animal=' + cat.id}
          >{cat.name ?? 'Mitfutter-Katze'} · {cat.location} · {cat.id.slice(-8)} →</a
        >
      {:else}
        <p>
          {cat.name ?? 'Mitfutter-Katze'} · {cat.location} · {cat.id.slice(-8)} · Keine aktiven Paten
        </p>
      {/if}
    {/each}
  {/if}
</div>

<style>
  section.paper {
    margin-bottom: 28px;
  }
  section a.paper {
    box-shadow: none;
    background: transparent;
    border: none;
    border-radius: 0;
    border-bottom: 1px solid var(--kh-border-divider);
    display: flex;
    align-items: center;
    padding-inline: 0;
    color: inherit;
  }
  section a:last-child {
    border-bottom: 0;
  }
  section a:hover span {
    text-decoration: underline;
  }
  section a div {
    display: grid;
    gap: 4px;
    flex: 1;
    overflow-wrap: anywhere;
  }
  section a span {
    color: var(--kh-text-accent);
    font-weight: 700;
  }
  section a img {
    width: 52px;
    height: 52px;
    border-radius: 50%;
    object-fit: cover;
    margin-right: 8px;
  }
  @media (max-width: 600px) {
    section a span {
      font-size: 13px;
    }
    section a img {
      width: 38px;
      height: 38px;
      margin-right: 2px;
    }
  }
  .paper {
    display: grid;
    gap: 6px;
    margin: 12px 0;
    padding: 16px;
  }
</style>
