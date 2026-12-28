<script lang="ts">
  import '$lib/motion/album.css'
  import Invitation from '$lib/components/account/Invitation.svelte'
  import Card from '$lib/components/public/Card.svelte'
  import { messages } from '$lib/i18n'
  let { data } = $props()
  let t = $derived(messages[data.locale])
</script>

<h1>
  {#if data.locale.startsWith('de')}Meine <em>{t.saved}</em>{:else}{t.saved}{/if}
</h1>
{#if data.cats.length}
  <div class="grid saved-cards">
    {#each data.cats as cat (cat.id)}<Card {cat} locale={data.locale} />{/each}
  </div>
{:else}
  <Invitation
    title={data.locale === 'en'
      ? 'Room for more'
      : data.locale === 'el'
        ? 'Υπάρχει ακόμα χώρος'
        : 'Hier ist noch Platz'}
    text={t.empty +
      ' ' +
      (data.locale === 'en'
        ? 'Your favourites are private. Updates require sponsorship.'
        : data.locale === 'el'
          ? 'Τα αγαπημένα σου είναι ιδιωτικά. Για νέα χρειάζεται αναδοχή.'
          : 'Die Merkliste ist privat. Für Updates brauchst du eine Patenschaft.')}
    href={data.prefix + '/katzen'}
    label={t.cats}
  />
{/if}

<style>
  @media (width > 760px) {
    .grid {
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    }
  }
</style>
