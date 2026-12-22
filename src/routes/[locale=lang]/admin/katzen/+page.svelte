<script lang="ts">
  import { mediaURL } from '$lib/profile'
  let { data } = $props()
  let query = $state('')
  let root = $derived('/' + data.locale + '/admin/katzen/')
</script>

<h1>Unsere <em>Katzen</em></h1>
<p>Profile, Sichtbarkeit und Patenschaften</p>
{#if data.assistant}<a class="action" href={root + 'neu'}>Neue Katze anlegen →</a>{/if}
<label>Katze oder Standort<input type="search" bind:value={query} /></label>
<div class="paper">
  {#each data.records.filter((c) => (c.name + ' ' + c.location)
      .toLowerCase()
      .includes(query.trim().toLowerCase())) as item (item.id)}
    <div class="row">
      {#each data.roster.filter((c) => c.id === item.id && c.photo) as cat (cat.id)}{#if cat.photo}<img
            width="52"
            height="52"
            src={mediaURL(cat.photo, false, 480)}
            alt=""
          />{/if}{/each}
      <a class="animal" href={root + item.id}
        ><span
          >{item.name || 'Mitfutter-Katze'} · {item.location}<br /><small
            >{item.id.slice(-8)} · {item.draft
              ? 'Entwurf'
              : item.listed
                ? 'Öffentlich'
                : 'Ausgeblendet'}</small
          ></span
        > Details</a
      >
      {#if item.live}<a href={'/' + data.locale + '/admin/gedenken/' + item.id}
          >Abschied & Nachsorge</a
        >{/if}
    </div>
  {/each}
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
  small {
    font-weight: 500;
  }
</style>
