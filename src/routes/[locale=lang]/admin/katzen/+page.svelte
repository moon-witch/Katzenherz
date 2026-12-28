<script lang="ts">
  import IdHint from '$lib/components/common/IdHint.svelte'
  import { liveSearch } from '$lib/navigation/liveSearch'
  import { placeholderIcon, mediaURL } from '$lib/profile'
  let { data } = $props()
  const photos = $derived(new Map(data.roster.map((c) => [c.id, c.photo])))
  function thumbnail(id: string) {
    const photo = photos.get(id)
    return photo ? mediaURL(photo, false, 480) : placeholderIcon
  }
  let query = $state('')
  let root = $derived(data.prefix + '/admin/katzen/')
</script>

<h1>{data.hidden ? 'Ausgeblendete' : 'Unsere'} <em>Katzen</em></h1>
<p>
  {data.hidden
    ? 'Diese Profile sind nicht öffentlich sichtbar. Neue Entwürfe und Gedenkseiten sind hier nicht enthalten.'
    : 'Profile, Sichtbarkeit und Patenschaften'}
</p>
{#if data.assistant && !data.hidden}<a class="action" href={root + 'neu'}>Neue Katze anlegen →</a
  >{/if}
{#if !data.hidden}<p><a href={root + 'paten'}>Katzen mit weniger als drei Paten</a></p>{/if}
<label
  >Katze oder Standort<input
    type="search"
    value={query}
    {@attach liveSearch((value) => (query = value))}
  /></label
>
<div class="paper">
  {#each data.records.filter((c) => (c.name + ' ' + c.location)
      .toLowerCase()
      .includes(query.trim().toLowerCase())) as item (item.id)}
    <div class="row">
      <img width="52" height="52" src={thumbnail(item.id)} alt="" />
      <a class="animal" href={root + item.id}
        ><span
          >{item.name || 'Mitfutter-Katze'} · {item.location}<br /><small
            >{data.hidden && item.draft
              ? 'Ausgeblendet · Entwurf'
              : item.draft
                ? 'Entwurf'
                : item.listed
                  ? 'Öffentlich'
                  : 'Ausgeblendet'}</small
          ></span
        > Details</a
      >
      <IdHint value={item.id} label="Katze" />{#if item.live}<a
          href={root + 'paten/details?animal=' + item.id}>Patenschaften</a
        ><a href={data.prefix + '/admin/gedenken/' + item.id}>Abschied & Nachsorge</a>{/if}
    </div>
  {:else}<p role="status">
      {query ? 'Keine passenden Katzen.' : 'Keine ausgeblendeten Katzen.'}
    </p>{/each}
</div>

<style>
  img {
    object-fit: cover;
    border-radius: 12px;
  }
  .action {
    width: auto;
    padding-inline: 24px;
    margin: 12px 0;
  }
  .row,
  .animal {
    display: flex;
    align-items: center;
    gap: 14px;
  }
  .paper {
    margin-top: 16px;
    container-type: inline-size;
  }
  .row {
    padding-block: 14px;
    min-height: 62px;
    border-bottom: 1px solid var(--kh-border-divider);
    flex-wrap: wrap;
  }
  .animal {
    justify-content: space-between;
    flex: auto;
  }
  .row a {
    color: var(--kh-text-accent);
  }
  .animal span {
    color: var(--kh-text-primary);
  }
  @container (max-width:530px) {
    .row {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      gap: 0 12px;
      padding-block: 8px;
    }
    .row img {
      grid-column: 1;
      align-self: start;
    }
    .row a {
      grid-column: 1/-1;
    }
    .row:has(img) a {
      grid-column: 2;
    }
    .row a:not(.animal) {
      font-size: var(--kh-size-small);
    }
    .row:last-child {
      border-bottom: none;
    }
    .animal {
      gap: 6px;
    }
  }
  small {
    font-weight: 500;
  }
</style>
