<script lang="ts">
  import IdHint from '$lib/components/common/IdHint.svelte'
  import { when } from '$lib/giving'
  import Icon from '$lib/Icon.svelte'
  let { data } = $props()
  let base = $derived(data.prefix + '/admin/inhalte/')
</script>

<h1>Geschichten <em>· {data.items.length}</em></h1>
{#if data.assistant}<a class="action" href={base + 'neu'}>Neue Geschichte →</a>{/if}
<div class="stories">
  {#each data.items as item (item.entry)}
    <div class="identifiable">
      <a class="story-row" href={base + item.entry} aria-label={item.title + ' · ' + item.location}>
        {#if item.image}<img
            src={'/api/stories/' + item.version + '?w=480' + (item.published ? '' : '&preview=1')}
            alt=""
            loading="lazy"
            width="144"
            height="144"
          />{/if}
        <div>
          <div class="info">
            <strong
              >{item.published
                ? 'Veröffentlicht'
                : item.approved
                  ? 'Geprüfter Entwurf'
                  : 'Entwurf'}</strong
            >
            {when(data.locale, item.published ?? item.created)}
          </div>
          <h2>{item.title}</h2>
          <span
            >{item.byline} · {item.location}{#if !item.region}
              · Region prüfen{/if}</span
          >
          <p>{item.excerpt}</p>
        </div>
        <Icon name="arrow" size={20} />
      </a>
      <IdHint label="Blogeintrag" value={item.entry} />
    </div>
  {:else}
    <p>Noch keine eigenen Geschichten.</p>
  {/each}
</div>

<style>
  .identifiable {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 4px;
  }
  .stories {
    container-type: inline-size;
    margin-top: 20px;
  }
  .story-row {
    display: flex;
    align-items: center;
    gap: 22px;
    border: 1px solid #dedacd;
    border-radius: 22px;
    padding: 20px;
    margin-bottom: 16px;
    overflow-wrap: anywhere;
    transition: background 0.2s;
  }
  .story-row:hover,
  .story-row:focus-visible {
    background: var(--kh-palette-cream);
  }
  .story-row > div {
    flex: 1;
    min-width: 0;
  }
  img {
    border-radius: 16px;
    object-fit: cover;
  }
  .info {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px 12px;
    font-size: var(--kh-size-small);
  }
  strong {
    padding: 4px 10px;
    background: #edf1e8;
    border-radius: 18px;
  }
  h2 {
    font-size: var(--kh-size-preview-section);
    margin: 10px 0 4px;
  }
  span {
    font-size: var(--kh-size-label);
    font-weight: 700;
  }
  p {
    margin: 6px 0 0;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    line-clamp: 2;
    -webkit-line-clamp: 2;
    overflow: hidden;
    font-weight: 400;
  }
  @container (max-width:600px) {
    .story-row {
      display: block;
      padding: 16px;
    }
    img {
      float: right;
      width: 80px;
      height: 80px;
      margin: 0 0 8px 10px;
    }
    .story-row :global(svg) {
      display: none;
    }
  }
</style>
