<script lang="ts">
  import { matchesWords } from '$lib/kai/capabilities'
  import IdHint from '$lib/components/common/IdHint.svelte'
  import { liveSearch } from '$lib/navigation/liveSearch'
  import { when } from '$lib/giving'
  let { data } = $props()
  let base = $derived(data.prefix + '/admin/entwuerfe/')
  let query = $state('')
  let matches = $derived(
    data.drafts.filter((item) =>
      matchesWords(query, item.name ?? 'Mitfutter-Katze', item.location, item.excerpt),
    ),
  )
</script>

<div class="finance">
  {#if data.animal}
    <h1>Private Timeline</h1>
    <p>{data.cat?.name ?? 'Mitfutter-Katze'} · {data.cat?.location}</p>
    <p>
      Wähle eines deiner veröffentlichten Updates aus. Prüfe den Inhalt und bestätige danach die
      Entfernung. Bereits verschickte E-Mails bleiben erhalten.
    </p>
  {:else}
    <h1>Deine <em>Paten-Entwürfe</em></h1>
    <p>Öffne ein Update, um es zu ändern oder freizugeben. Entwürfe bleiben privat.</p>
  {/if}
  {#if data.drafts.length}
    <label
      >Katze, Ort oder Text<input
        type="search"
        value={query}
        {@attach liveSearch((value) => (query = value))}
      /></label
    >
    <p role="status">{matches.length} Treffer</p>
    <section class="drafts">
      {#each matches as item (item.id)}
        <a
          class="paper"
          href={!data.assistant
            ? base + item.id
            : item.published
              ? data.prefix + '/admin/werkstatt/ruecknahme?entity=' + item.version
              : data.prefix + '/admin?task=' + item.id}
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
            <p>{item.excerpt}</p>
            <small
              >{item.published ? 'Veröffentlicht' : 'Entwurf'} · {when(
                data.locale,
                item.published ?? item.created,
              )} · {item.media} Medien</small
            >
          </div>
          <span
            >{!data.assistant ? 'Ansehen' : item.published ? 'Entfernung prüfen' : 'Fortsetzen'} →</span
          ></a
        >
        <IdHint value={item.id} label="Update" />{/each}
    </section>
  {:else}
    <p role="status">
      {data.animal
        ? 'Du hast für diese Katze noch keine verfügbaren Updates veröffentlicht.'
        : 'Keine offenen Paten-Entwürfe. Starte „Update für Paten“ für eine neue Nachricht. Nicht als Entwurf gespeicherte Gespräche findest du unter „Chats“.'}
    </p>
  {/if}
</div>

<style>
  .drafts a.paper p {
    display: -webkit-box;
    line-clamp: 2;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .drafts a.paper {
    margin-block: 4px;
    padding: 10px;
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
    min-width: 0;
    overflow-wrap: anywhere;
  }
  section a span {
    max-width: 35%;
    overflow-wrap: anywhere;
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
      font-size: var(--kh-size-small);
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
