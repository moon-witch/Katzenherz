<script lang="ts">
  import HistoryLinks from '$lib/components/account/HistoryLinks.svelte'
  import Campaign from '$lib/components/giving/Campaign.svelte'
  import Story from '$lib/components/public/Story.svelte'
  import { documents } from '$lib/account/documents'
  import { impact } from '$lib/impact'
  import { giving, money, when } from '$lib/giving'
  import { messages } from '$lib/i18n'
  let { data } = $props()
  let locale = $derived(data.locale),
    t = $derived(impact[locale]),
    g = $derived(giving[locale]),
    base = $derived(data.prefix)
  import Icon from '$lib/Icon.svelte'
  import { page } from '$app/state'
  let custom = $derived(page.url.searchParams.has('from'))
  let member = $derived(base + '/mein-bereich')
</script>

<h1>{t.title} <em>{t.accent}</em></h1>
<section class="paper soft summary">
  <div>
    <h2>{money(locale, data.total)}</h2>
    <p>{g.total}</p>
    <dl>
      <div>
        <dt>{t.paid}</dt>
        <dd>{money(locale, data.settled)}</dd>
      </div>
      <div>
        <dt>{t.refunds}</dt>
        <dd>{money(locale, data.refunds)}</dd>
      </div>
    </dl>
  </div>
  <div class="filter">
    <div class="periods">
      <a aria-current={!custom && data.range ? 'true' : undefined} href={member + '/wirkung'}
        >{t.month}</a
      >
      <a aria-current={!data.range ? 'true' : undefined} href="?period=all">{t.all}</a>
    </div>
    {#key page.url.search}
      <form method="GET">
        <label
          >{t.from}<input type="date" name="from" required value={data.range?.from ?? ''} /></label
        >
        <label>{t.to}<input type="date" name="to" required value={data.range?.to ?? ''} /></label>
        <button>{t.apply}</button>
      </form>
    {/key}
  </div>
</section>
<div class="member-columns">
  <section class="paper">
    <h3>{g.history}</h3>
    {#each data.payments as row (row.entry)}
      <a class="record member-link" href={base + '/beitrag/' + row.id}>
        <Icon name={row.gift ? 'gift' : row.animal ? 'paw' : row.slug ? 'bowl' : 'heart'} />
        <span
          >{row.gift ? t.gift + ' · ' : ''}{row.name ??
            (row.animal ? messages[locale].colony : g.association)}
          <small>{when(locale, row.booked)} · {row.method}</small></span
        >
        <strong
          >{money(locale, row.amount, row.currency)}{#if row.amount < 0}<small>{t.refunds}</small
            >{/if}</strong
        >
      </a>
    {:else}<p>{t.empty}</p>{/each}
    <HistoryLinks next={data.next} />
    <p class="note">{t.note}</p>
    <a href={member + '/zahlungen'}>{g.billing} →</a>
  </section>
  <aside>
    <div class="paper sage">
      <h3>{locale.startsWith('de') ? 'Deine Jahresbelege' : documents[locale].title}</h3>
      <p>{g.certificate}</p>
      <a href={member + '/bescheinigungen'}>{documents[locale].title} →</a>
    </div>
    <div class="paper">
      <h3>{t.help}</h3>
      <p>{t.together}</p>
      {#if data.story}<Story item={data.story} {locale} card />{/if}
      <a href={base + '/aktuelles'}>{t.news} →</a>
    </div>
  </aside>
</div>
{#if data.campaigns.length}
  <div class="community">
    <h2>{t.campaigns} &amp; {t.results}</h2>
    <p>
      {locale === 'en'
        ? 'All supporters · entire campaign'
        : locale === 'el'
          ? 'Όλοι οι υποστηρικτές · όλη η διάρκεια'
          : 'Alle Unterstützenden · gesamte Laufzeit'}
    </p>
    <div class="campaigns">
      {#each data.campaigns.slice(0, 3) as campaign (campaign.id)}<div class="paper">
          <Campaign {campaign} {locale} summaryOnly />
        </div>{/each}
    </div>
    <a href={base + '/helfen#ergebnisse'}>{t.campaigns} →</a>
  </div>
{/if}

<style>
  .summary,
  aside,
  .campaigns {
    display: grid;
    gap: var(--member-gap);
    align-items: start;
  }
  .summary {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.23fr);
    align-items: center;
    margin-bottom: var(--member-gap);
  }
  .summary h2 {
    color: var(--kh-text-accent);
    margin: 0;
    font: 500 clamp(2.1rem, 5cqw, 3.8rem)/1.1 var(--kh-family-display);
    overflow-wrap: anywhere;
  }
  p,
  a,
  form,
  dl {
    font-size: 1rem;
  }
  p {
    line-height: 1.55;
    margin: 8px 0 16px;
  }
  h3 {
    margin: 0 0 12px;
    font: 500 clamp(1.55rem, 3cqw, 2rem)/1.14 var(--kh-family-display);
    overflow-wrap: anywhere;
  }
  dl,
  form,
  .periods {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    align-items: end;
    margin: 0;
  }
  dl {
    gap: 10px 24px;
  }
  dd {
    margin: 3px 0 0;
    font-weight: 800;
  }
  dt,
  .note {
    color: var(--kh-text-secondary);
    font-size: 0.92rem;
  }
  .periods {
    background: var(--kh-surface-raised);
    padding: 4px;
    gap: 3px;
    border-radius: 22px;
    align-items: stretch;
  }
  .periods a {
    justify-content: center;
    flex: 1 1 8rem;
    text-align: center;
    padding: 9px 5px;
    text-decoration: none;
    border-radius: 20px;
  }
  .periods a[aria-current] {
    background: var(--kh-surface-private);
    color: var(--kh-text-accent);
  }
  form {
    margin-top: 16px;
  }
  label {
    flex: 1 1 9rem;
    min-width: 0;
    display: grid;
    gap: 4px;
  }
  input {
    width: 100%;
    min-width: 0;
    min-height: 46px;
    padding: 8px;
  }
  button {
    flex: 1 1 6rem;
    min-height: 46px;
    padding: 10px;
  }
  .record {
    border-bottom: 1px solid var(--kh-border-divider);
    border-radius: 0;
    flex-wrap: wrap;
    padding: 16px 4px;
    gap: 8px;
  }
  .record span {
    flex: 1 1 8rem;
    overflow-wrap: anywhere;
  }
  .record strong {
    margin-left: auto;
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  .record small {
    margin-top: 4px;
  }
  .note {
    margin-top: 20px;
  }
  .community {
    margin-top: 44px;
  }
  .campaigns {
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 285px), 1fr));
    margin-bottom: 20px;
  }
  @container (max-width:820px) {
    .summary {
      grid-template-columns: 1fr;
    }
  }
  @container (max-width:500px) {
    label {
      flex-basis: 45%;
    }
    button {
      flex-basis: 100%;
    }
    .periods a {
      font-size: 0.9rem;
      flex-basis: 7rem;
    }
  }
  @container (max-width:345px) {
    label {
      flex-basis: 100%;
    }
  }
</style>
