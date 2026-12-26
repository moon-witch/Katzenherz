<script lang="ts">
  import { page } from '$app/state'
  import { routePrefix } from '$lib/routePrefix'
  import { appeal, journey, day } from '$lib/journey'
  import Postcard from '$lib/Postcard.svelte'
  import type { Campaign } from '$lib/server/content/campaigns'
  import { impact } from '$lib/impact'
  import type { Locale } from '$lib/i18n'
  import { messages } from '$lib/i18n'
  import { giving, campaignMoney, when } from '$lib/giving'
  let {
    campaign,
    locale,
    detail = false,
    preview = false,
    meterOnly = false,
    summaryOnly = false,
  }: {
    campaign: Campaign
    locale: Locale
    detail?: boolean
    preview?: boolean
    meterOnly?: boolean
    summaryOnly?: boolean
  } = $props()
  let t = $derived(impact[locale]),
    g = $derived(giving[locale]),
    href = $derived(routePrefix() + '/aktionen/' + campaign.slug)
  let j = $derived(journey[locale]),
    item = $derived(appeal(campaign, locale))
  let translated = $derived(locale === 'de' ? null : campaign.translations?.[locale])
  let copy = $derived(translated || campaign)
  let language = $derived(translated ? locale : 'de')
  let percent = $derived(
    new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 }).format(
      campaign.total / campaign.target,
    ),
  )
</script>

{#if detail && item.src}<Postcard
    variant="poster"
    city=""
    caption={copy.alt || 'KatzenHerz'}
    {language}
    alt={copy.alt ?? ''}
    src={item.src + (preview ? '?preview=1' : '')}
  />{/if}
<div class="meter">
  {#if !detail && !meterOnly && item.src}<img
      src={item.src + (preview ? '?preview=1' : '')}
      alt={copy.alt ?? ''}
      lang={language}
    />{/if}
  {#if item.demo}<small>{j.demo} · </small>{/if}
  {#if !meterOnly && locale !== 'de' && !translated}<small>{messages[locale].fallback}</small>{/if}
  {#if detail}
    <h1 lang={language}>{copy.title}</h1>
    <p lang={language}>{copy.purpose}</p>
  {:else if !meterOnly}
    <h2>
      {#if preview}<span lang={language}>{copy.title}</span>{:else}<a {href} lang={language}
          >{copy.title}</a
        >{/if}
    </h2>
    <p lang={language}>{copy.purpose}</p>
  {/if}
  <div class="numbers">
    <strong>{campaignMoney(locale, campaign.total, page.data)}</strong><span
      >{g.goal} {campaignMoney(locale, campaign.target, page.data)}</span
    >
  </div>
  <progress
    aria-label={g.goal}
    max={campaign.target}
    value={Math.max(0, Math.min(campaign.target, campaign.total))}
  ></progress>
  <small
    >{percent} · {#if !campaign.open}{g.closed} ·
    {/if}{g.by}
    {day(campaign, locale)}</small
  >
  {#if detail}
    {#if !preview}
      {#if campaign.open}<a class="action" href="#donation">{j.give}</a>{:else}<p>
          {g.closed}
        </p>{/if}
    {/if}
    <details>
      <summary>{j.calc}</summary><time datetime={campaign.closedAt ?? campaign.closes}
        >{when(locale, campaign.closedAt ?? campaign.closes)} · Europe/Zurich</time
      >
      <p>
        {t.paid}
        {campaignMoney(locale, campaign.settled, page.data)} · {t.refunds}
        {campaignMoney(locale, campaign.refunds, page.data)}
      </p>
      <p>
        {locale === 'en'
          ? 'We count confirmed donations less refunds. When the campaign closes, new donations stop. Results and published reports stay here.'
          : locale === 'el'
            ? 'Μετράμε τις επιβεβαιωμένες δωρεές μείον τις επιστροφές. Μετά τη λήξη δεν δεχόμαστε νέες δωρεές για τη δράση. Τα αποτελέσματα και οι αναφορές παραμένουν εδώ.'
            : 'Wir zählen bestätigte Spenden abzüglich Erstattungen. Nach Abschluss nehmen wir keine neuen Spenden für diese Aktion an. Ergebnisse und veröffentlichte Berichte bleiben hier verfügbar.'}
      </p>
    </details>
  {:else if !summaryOnly && !meterOnly && campaign.open && !preview}<a
      class="action"
      href={href + '#donation'}
      aria-label={j.give + ' · ' + copy.title}>{j.give}</a
    >{/if}
</div>

<style>
  .meter > small {
    display: block;
  }
  img {
    width: 100%;
    height: 220px;
    object-fit: cover;
    border-radius: 12px;
  }
  summary {
    padding: 14px 0;
    cursor: pointer;
  }
  .numbers > * {
    white-space: nowrap;
  }
  .meter .action {
    display: flex;
    width: fit-content;
  }
  h1 {
    text-wrap: balance;
  }
  .action {
    width: auto;
    padding-inline: 24px;
    margin-top: 18px;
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
