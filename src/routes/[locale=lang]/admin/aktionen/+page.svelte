<script lang="ts">
  import IdHint from '$lib/components/common/IdHint.svelte'
  import { money } from '$lib/giving'
  import { appeal, day } from '$lib/journey'
  import Campaign from '$lib/components/giving/Campaign.svelte'
  import Icon from '$lib/Icon.svelte'
  let { data } = $props()
  let base = $derived(data.prefix + '/admin/aktionen/')
  const managing = $derived(data.assistant && data.manage)
  import { matchesWords } from '$lib/kai/capabilities'
  let query = $state('')
  let rows = $derived(
    data.items
      .filter((item) => matchesWords(query, item.title, item.purpose))
      .map((item) => ({
        item,
        src: item.live
          ? appeal(item.live, 'de').src
          : item.image
            ? '/api/campaigns/' + item.version + '?preview=1'
            : '',
      })),
  )
</script>

<h1>Spendenaktionen <em>· {data.items.length}</em></h1>
{#if data.assistant && !managing}<a class="action" href={base + 'neu'}>Neue Aktion →</a>{/if}
{#if data.items.length > 3}<input
    type="search"
    aria-label="Aktionen durchsuchen"
    placeholder="Titel oder Zweck suchen"
    bind:value={query}
  />{/if}
<div class={['funds', { compact: data.assistant }]}>
  {#each rows as { item, src } (item.id)}
    <div class="identifiable">
      <a class="fund" href={base + item.id + (managing ? '?manage=1' : '')}>
        <div class="intro">
          {#if src}<img loading="lazy" {src} width="116" height="116" alt="" />{/if}
          <div>
            <div class="tags">
              {#if item.live}<strong>{item.live.open ? 'Offen' : 'Abgeschlossen'}</strong>{/if}
              {#if item.draft}<strong
                  >{item.approved
                    ? 'Geprüfter Entwurf'
                    : item.live
                      ? 'Änderungen im Entwurf'
                      : 'Entwurf'}</strong
                >{/if}
            </div>
            <h2>{item.title}</h2>
            <p>{item.purpose}</p>
          </div>
        </div>
        {#if item.live}
          <Campaign campaign={item.live} locale={data.locale} meterOnly />
        {:else}
          <p>
            Ziel <b>{money(data.locale, item.target)}</b> · Geplant bis {day(item, data.locale)}
          </p>
        {/if}
        <span>Details <Icon name="arrow" size={16} /></span>
      </a><IdHint label="Aktion" value={item.id} />
    </div>
  {:else}
    <p>{data.items.length ? 'Keine passende Aktion.' : 'Noch keine Spendenaktionen.'}</p>
  {/each}
</div>

<style>
  .compact .intro p {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .compact .intro img {
    width: 68px;
    height: 68px;
    object-fit: cover;
  }
  .compact .fund {
    padding: 10px;
    gap: 6px;
  }
  .identifiable {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 4px;
  }
  .funds {
    container-type: inline-size;
    margin-top: 20px;
  }
  .fund {
    display: block;
    overflow-wrap: anywhere;
    border: 1px solid #dedacd;
    background: white;
    border-radius: 22px;
    padding: clamp(16px, 3cqi, 30px);
    margin-bottom: 18px;
  }
  .fund:hover,
  .fund:focus-visible {
    border-color: var(--kh-palette-berry);
  }
  .intro {
    display: flex;
    align-items: center;
    gap: 22px;
  }
  .intro > div {
    min-width: 0;
  }
  img {
    object-fit: cover;
    border-radius: 16px;
    flex-shrink: 0;
  }
  .tags,
  span {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    font-size: var(--kh-size-label);
  }
  strong {
    background: #edf1e8;
    padding: 4px 10px;
    border-radius: 18px;
  }
  h2 {
    font-size: var(--kh-size-preview-section);
    margin: 10px 0 0;
  }
  p {
    margin: 8px 0;
    font-weight: 400;
  }
  .intro p {
    display: -webkit-box;
    line-clamp: 2;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  span {
    margin-top: 10px;
    color: var(--kh-palette-berry);
    font-weight: 800;
    text-decoration: underline;
    text-underline-offset: 4px;
  }
  @container (max-width:540px) {
    .intro {
      display: block;
    }
    img {
      float: right;
      width: 76px;
      height: 76px;
      margin: 0 0 10px 10px;
    }
  }
</style>
