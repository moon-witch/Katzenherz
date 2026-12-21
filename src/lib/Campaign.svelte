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
    preview = false,
    meterOnly = false,
  }: {
    campaign: Campaign
    locale: Locale
    detail?: boolean
    preview?: boolean
    meterOnly?: boolean
  } = $props()
  let t = $derived(impact[locale]),
    g = $derived(giving[locale]),
    href = $derived('/' + locale + '/aktionen/' + campaign.slug)
  let translated = $derived(locale === 'de' ? null : campaign.translations?.[locale])
  let copy = $derived(translated || campaign)
  let language = $derived(translated ? locale : 'de')
  let percent = $derived(
    new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 }).format(
      campaign.total / campaign.target,
    ),
  )
</script>

{#if detail && campaign.image}<img
    class="campaign-photo"
    lang={language}
    alt={copy.alt ?? ''}
    src={'/api/campaigns/' + campaign.revision + (preview ? '?preview=1' : '')}
  />{/if}
<div class="meter">
  {#if !meterOnly && locale !== 'de' && !translated}<small>{messages[locale].fallback}</small>{/if}
  {#if detail}
    <h1 lang={language}>{copy.title}</h1>
    <p lang={language}>{copy.purpose}</p>
  {:else if !meterOnly}
    <a {href} lang={language}>{copy.title} →</a>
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
    {when(
      locale,
      campaign.closedAt ?? new Date(new Date(campaign.closes).getTime() - 1).toISOString(),
    )}</small
  >
  {#if detail}
    {#if !preview}
      {#if campaign.open}<a class="action" href="#donation">{g.donate} →</a>{:else}<p>
          {g.closed}
        </p>{/if}
    {/if}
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
  .campaign-photo {
    width: 94%;
    margin: 1rem auto;
    display: block;
    aspect-ratio: 1.35;
    object-fit: cover;
    transform: rotate(-3deg);
    border: 10px solid white;
    box-shadow: 0 6px 16px #4524081a;
  }
  .meter {
    margin: 1rem 0;
    text-align: left;
  }
  a:not(.action) {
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
