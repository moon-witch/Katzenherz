<script lang="ts">
  import HistoryLinks from '$lib/components/account/HistoryLinks.svelte'
  import Campaign from '$lib/components/giving/Campaign.svelte'
  import Story from '$lib/components/public/Story.svelte'
  import { impact } from '$lib/impact'
  import { giving, money, when } from '$lib/giving'
  import { messages } from '$lib/i18n'
  let { data } = $props()
  let locale = $derived(data.locale),
    t = $derived(impact[locale]),
    g = $derived(giving[locale]),
    base = $derived(data.prefix)
</script>

<h1>{t.title} <em>{t.accent}</em></h1>
<form method="GET">
  <label>{t.from}<input type="date" name="from" required value={data.range?.from ?? ''} /></label>
  <label>{t.to}<input type="date" name="to" required value={data.range?.to ?? ''} /></label>
  <button>{t.apply}</button>
  <a href={base + '/mein-bereich/wirkung'}>{t.month}</a>
  <a href="?period=all">{t.all}</a>
</form>
<p>{t.note}</p>
<div class="columns">
  <section class="paper">
    <h2>{money(locale, data.total)}</h2>
    <p>{g.total} · {data.range ? data.range.from + ' – ' + data.range.to : t.all}</p>
    <p>{t.paid} {money(locale, data.settled)} · {t.refunds} {money(locale, data.refunds)}</p>
    {#each data.payments as row (row.entry)}
      <a class="record" href={base + '/beitrag/' + row.id}>
        <span
          ><strong
            >{row.amount < 0 ? t.refunds + ' · ' : ''}{row.gift ? t.gift + ' · ' : ''}{row.name ??
              (row.animal ? messages[locale].colony : g.association)} · {row.method}</strong
          >
          <small>{when(locale, row.booked)}</small></span
        >
        <span>{money(locale, row.amount, row.currency)}</span>
      </a>
    {:else}<p>{t.empty}</p>{/each}
    <HistoryLinks next={data.next} />
    <p>{g.certificate}</p>
    <a href={base + '/mein-bereich/zahlungen'}>{g.billing}</a>
  </section>
  <aside>
    <h2>{t.help}</h2>
    <p>{t.together}</p>
    {#if data.story}<Story item={data.story} {locale} card />{/if}
    <a href={base + '/aktuelles'}>{t.news}</a>
    {#if data.campaigns.length}
      <h3>{t.campaigns} &amp; {t.results}</h3>
      <p>
        {locale === 'en'
          ? 'All supporters · entire campaign'
          : locale === 'el'
            ? 'Όλοι οι υποστηρικτές · όλη η διάρκεια'
            : 'Alle Unterstützenden · gesamte Laufzeit'}
      </p>
      {#each data.campaigns.slice(0, 3) as campaign (campaign.id)}<Campaign
          {campaign}
          {locale}
        />{/each}
      <a href={base + '/helfen#ergebnisse'}>{t.campaigns}</a>
    {/if}
  </aside>
</div>

<style>
  form,
  .record {
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
    align-items: end;
  }
  button,
  input {
    width: auto;
    max-width: 100%;
  }
  label {
    min-width: 0;
  }
  form a {
    padding: 10px 0;
  }
  .columns {
    display: grid;
    gap: clamp(20px, 4vw, 48px);
    align-items: start;
    grid-template-columns: minmax(0, 1fr);
  }
  h2 {
    font:
      400 2rem Georgia,
      serif;
    color: inherit;
    margin: 0;
  }
  .record {
    justify-content: space-between;
    align-items: center;
    color: inherit;
    padding: 16px 0;
    border-bottom: 1px solid var(--kh-palette-cream);
  }
  small {
    display: block;
  }
  .record > span:first-child {
    flex: 1 1 8rem;
  }
  aside > a {
    color: var(--kh-palette-rose);
  }
  section > a:last-child {
    display: inline-block;
    margin-top: 1rem;
  }
  @media (min-width: 960px) {
    .columns {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
