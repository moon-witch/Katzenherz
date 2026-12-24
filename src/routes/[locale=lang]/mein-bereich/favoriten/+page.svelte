<script lang="ts">
  import Icon from '$lib/Icon.svelte'
  import Card from '$lib/components/public/Card.svelte'
  import { messages } from '$lib/i18n'
  let { data } = $props()
  let t = $derived(messages[data.locale])
</script>

<h1>
  {#if data.locale.startsWith('de')}Meine <em>{t.saved}</em>{:else}{t.saved}{/if}
</h1>
{#if !data.cats.length}<p>
    {data.locale === 'en'
      ? 'Your favourites are private. Updates require sponsorship.'
      : data.locale === 'el'
        ? 'Τα αγαπημένα σου είναι ιδιωτικά. Για νέα χρειάζεται αναδοχή.'
        : 'Die Merkliste ist privat. Für Updates brauchst du eine Patenschaft.'}
  </p>{/if}
<div class="grid">
  {#each data.cats as cat (cat.id)}<Card {cat} locale={data.locale} />{:else}<div>
      <div class="paper">
        <span><Icon name="heart" size={26} /></span>
        <h2>
          {data.locale === 'en'
            ? 'Room for more'
            : data.locale === 'el'
              ? 'Υπάρχει ακόμα χώρος'
              : 'Hier ist noch Platz'}
        </h2>
        <p>{t.empty}</p>
      </div>
      <a class="action" href={data.prefix + '/katzen'}>{t.cats}</a>
    </div>{/each}
</div>

<style>
  .grid:has(.paper) {
    grid-template-columns: 100%;
  }
  .action {
    width: auto;
    margin-top: 30px;
    padding-inline: 24px;
  }
  span {
    display: inline-grid;
    place-items: center;
    width: 54px;
    height: 54px;
    color: var(--kh-text-accent);
    background: var(--kh-surface-highlight);
    border-radius: 50%;
  }
</style>
