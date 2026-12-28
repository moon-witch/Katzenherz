<script lang="ts">
  import { routePrefix } from '$lib/routePrefix'
  import { page } from '$app/state'
  import { association } from '$lib/association'
  import { messages, isLocale } from '$lib/i18n'
  import Postcard from '$lib/Postcard.svelte'
  let locale = $derived.by(() => {
    const value: string = page.data.locale ?? page.url.pathname.split('/')[1]
    return isLocale(value) ? value : 'de'
  })
  let copy = $derived(
    locale === 'en'
      ? ['Where is the', 'cat?', 'This link is no longer available. Browse the cats or contact us.']
      : locale === 'el'
        ? [
            'Πού είναι η',
            'γάτα;',
            'Ο σύνδεσμος δεν είναι πλέον διαθέσιμος. Δες τις γάτες ή επικοινώνησε μαζί μας.',
          ]
        : [
            'Wo ist die',
            'Katze?',
            'Dieser Link ist nicht mehr verfügbar. Suche nach dem Namen oder frag uns direkt.',
          ],
  )
</script>

<svelte:head><title>{page.status} · KatzenHerz</title></svelte:head>
{#if page.status === 404}
  <section class="split">
    <Postcard scene="cali" variant="poster" />
    <div>
      <h1>{copy[0]} <em>{copy[1]}</em></h1>
      <p>{copy[2]}</p>
      <a class="action" href={routePrefix() + '/katzen'}>{messages[locale].cats} →</a>
      <a href={routePrefix() + '/kontakt'}>{association[locale].nav.kontakt} →</a>
    </div>
  </section>
{:else}
  <h1>{page.status}</h1>
  <p>{page.error?.message}</p>
  <a href={routePrefix() || '/'}>{association[locale].home} →</a>
{/if}

<style>
  section {
    background: var(--kh-surface-feature);
    border-radius: 24px;
    padding: 5% 6%;
    gap: 8%;
    align-items: center;
  }
  p {
    font-size: var(--kh-size-lead);
  }
  .action {
    width: auto;
    padding-inline: 24px;
    margin: 10px 12px 10px 0;
  }
  a:not(.action) {
    color: var(--kh-text-accent);
  }
  @media (max-width: 760px) {
    section {
      gap: 24px;
      padding: 8% 6% 5%;
      align-items: stretch;
    }
    p {
      font-size: var(--kh-size-body);
    }
  }
</style>
