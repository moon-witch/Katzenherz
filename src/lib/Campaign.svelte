<script lang="ts">
  import type { Campaign } from './server/campaigns'
  import { impact } from './impact'
  import type { Locale } from './i18n'
  import { messages } from './i18n'
  import { giving, money, when } from './giving'
  let {
    campaign,
    locale,
    detail = false,
  }: { campaign: Campaign; locale: Locale; detail?: boolean } = $props()
  let t = $derived(impact[locale]),
    g = $derived(giving[locale]),
    href = $derived('/' + locale + '/aktionen/' + campaign.slug)
  let percent = $derived(
    new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 }).format(
      campaign.total / campaign.target,
    ),
  )
</script>

<div class="meter">
  {#if locale !== 'de'}<small>{messages[locale].fallback}</small>{/if}
  {#if detail}
    <h1 lang="de">{campaign.title}</h1>
    <p lang="de">{campaign.purpose}</p>
  {:else}
    <a {href} lang="de">{campaign.title} →</a>
  {/if}
  <div class="numbers">
    <strong>{money(locale, campaign.total)}</strong><span
      >{g.goal} {money(locale, campaign.target)}</span
    >
  </div>
  <progress aria-label={g.goal} max={campaign.target} value={campaign.total}></progress>
  <small
    >{percent} · {#if !campaign.open}{g.closed} ·
    {/if}{g.by}
    {when(locale, campaign.closes)}</small
  >
  {#if detail}
    <p>
      {t.paid}
      {money(locale, campaign.settled)} · {t.refunds}
      {money(locale, campaign.refunds)}
    </p>
    <p>
      {locale === 'en'
        ? 'We count confirmed donations less refunds. When the campaign closes, new donations stop. Results and published reports stay here.'
        : locale === 'el'
          ? 'Μετράμε τις επιβεβαιωμένες δωρεές μείον τις επιστροφές. Μετά τη λήξη δεν δεχόμαστε νέες δωρεές για τη δράση. Τα αποτελέσματα και οι αναφορές παραμένουν εδώ.'
          : 'Wir zählen bestätigte Spenden abzüglich Erstattungen. Nach Abschluss nehmen wir keine neuen Spenden für diese Aktion an. Ergebnisse und veröffentlichte Berichte bleiben hier verfügbar.'}
    </p>
  {/if}
</div>

<style>
  .meter {
    margin: 1rem 0;
    text-align: left;
  }
  a {
    color: var(--kh-palette-rose);
  }
  .numbers {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 4px;
  }
  progress {
    display: block;
    width: 100%;
    margin: 8px 0;
    accent-color: var(--kh-palette-rose);
  }
</style>
