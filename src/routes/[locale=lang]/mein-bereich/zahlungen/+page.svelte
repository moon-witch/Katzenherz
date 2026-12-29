<script lang="ts">
  import { placeName } from '$lib/places'
  import { page } from '$app/state'
  import { disclosure } from '$lib/motion/disclosure'
  import { messages } from '$lib/i18n'
  import { giving, money, when } from '$lib/giving'
  import { documents } from '$lib/account/documents'
  import { coverage, stopLabel } from '$lib/account/coverage'
  import { impact } from '$lib/impact'
  import { contributionsCopy } from '$lib/contribution'
  import HistoryLinks from '$lib/components/account/HistoryLinks.svelte'
  import Direct from '$lib/components/account/Direct.svelte'
  import Amount from '$lib/components/account/Amount.svelte'
  import ConfirmButton from '$lib/components/common/ConfirmButton.svelte'
  import Icon from '$lib/Icon.svelte'
  let { data } = $props()
  let l = $derived(data.locale),
    t = $derived(giving[l]),
    i = $derived(impact[l]),
    c = $derived(coverage[l]),
    base = $derived(data.prefix + '/mein-bereich')
  let labels = $derived(
    l === 'en'
      ? [
          'Recurring donations',
          'One-time donations',
          'Donation to KatzenHerz',
          'Sponsorship',
          'Campaign',
          'Collection paused for review',
          'Without payment, your sponsorship ends on',
          'Inactive',
        ]
      : l === 'el'
        ? [
            'Μηνιαίες δωρεές',
            'Εφάπαξ δωρεές',
            'Δωρεά στον σύλλογο',
            'Αναδοχή',
            'Δράση',
            'Σε αναμονή ελέγχου',
            'Αν δεν γίνει η πληρωμή, η αναδοχή λήγει στις',
            'Ανενεργή',
          ]
        : [
            l === 'de-CH' ? 'Regelmässige Spenden' : 'Regelmäßige Spenden',
            'Einmalige Spenden',
            'Vereinsspende',
            'Patenschaft',
            'Aktion',
            'Einzug zur Prüfung pausiert',
            'Ohne Zahlung endet die Patenschaft am',
            'Inaktiv',
          ],
  )
  const date = (day: string) =>
    new Intl.DateTimeFormat(l, { dateStyle: 'short', timeZone: 'Europe/Zurich' }).format(
      new Date(day),
    )
  const method = (value: string) =>
    ({ paypal: 'PayPal', twint: 'TWINT', card: l.startsWith('de') ? 'Karte' : 'Card' })[
      value.toLowerCase()
    ] ?? value
  const custom = $derived(page.url.searchParams.has('from'))
</script>

{#snippet rows(items: typeof data.payments, history: boolean)}
  {#each items as row (row.entry)}
    <div class={['payment', { record: history }]}>
      <time datetime={row.booked} title={when(l, row.booked)}>{date(row.booked)}</time>
      <span
        >{#if row.gift}{i.gift} · {row.name ?? messages[l].colony}{row.location
            ? ' · ' + placeName(row.location, l)
            : ''}
        {:else if row.animal}{labels[3]} ·
          <a href={base + '/katzen/' + row.animal}
            >{row.name ?? messages[l].colony}{row.location
              ? ' · ' + placeName(row.location, l)
              : ''}</a
          >
        {:else if row.slug}{labels[4]} ·
          <a href={data.prefix + '/aktionen/' + row.slug}>{row.name}</a>
        {:else if row.method === 'transfer'}{row.name || labels[2]}{:else}{labels[2]}{/if}
        {#if row.amount < 0}<small>{i.refunds}</small>{/if}</span
      >
      {#if row.method === 'transfer'}<span class="value"
          >{money(l, row.amount, row.currency)}<small
            >{l === 'en'
              ? 'Bank transfer'
              : l === 'el'
                ? 'Τραπεζική μεταφορά'
                : 'Überweisung'}</small
          ></span
        >{:else}<a class="value" href={data.prefix + '/beitrag/' + row.id}
          >{money(l, row.amount, row.currency)}<small>{method(row.method)}</small></a
        >
      {/if}
    </div>
  {:else}<p>{history ? i.empty : t.empty}</p>{/each}
{/snippet}
<div class="donations">
  <div class="heading">
    <h1>{t.billing}</h1>
    <a class="archive-link" href={base + '/bescheinigungen'}
      ><Icon name="save" size={17} />{documents[l].title} →</a
    >
  </div>
  {#if page.url.searchParams.has('updated')}<p role="status">{contributionsCopy[l].saved}</p>{/if}
  <section class="paper">
    <h2>{labels[0]}</h2>
    <div class="scroll">
      {#each data.plans as plan (plan.id)}
        <div class="plan" id={'plan-' + plan.id} data-contract={plan.id}>
          <div>
            <a href={base + '/katzen/' + plan.animal}>{plan.name ?? messages[l].colony}</a>
            <small
              >{placeName(plan.location, l)} · {plan.state !== 'active'
                ? stopLabel(l, plan.state, plan.stopKind)
                : plan.paused
                  ? labels[5]
                  : plan.grace
                    ? t.failed
                    : plan.active
                      ? t.active
                      : labels[7]}</small
            >
          </div>
          <div>
            {money(l, plan.current, plan.currency)}
            <small
              >{method(plan.method)} ·
              <a href={data.prefix + '/beitrag/' + plan.id}>{plan.id.slice(-8)}</a></small
            >
            {#if plan.state === 'active' && plan.upcoming !== plan.current}<small
                >{contributionsCopy[l].next} · {money(l, plan.upcoming, plan.currency)}</small
              >{/if}
          </div>
          <div>
            {#if plan.state === 'active' && plan.grace}
              <a href={base + '/zahlungen/' + plan.id}>{t.refresh} →</a>
              {#if plan.cancelAt}<small>{labels[6]} {when(l, plan.cancelAt)}</small>{/if}
            {:else if !plan.paused || plan.state !== 'active'}
              <small>{plan.state === 'active' ? t.next : t.until}</small>
              {date(plan.state === 'active' ? plan.due : plan.paidEnd)}
            {/if}
            {#if plan.state === 'active' && plan.confirmed}<small
                >{c.confirmed} · {date(plan.confirmed)}</small
              >{/if}
          </div>
          {#if plan.state === 'active'}
            <details class="controls" {@attach disclosure}>
              <summary>{l === 'en' ? 'Manage' : l === 'el' ? 'Διαχείριση' : 'Verwalten'}</summary>
              <div>
                {#if plan.editable}{#key plan.upcoming}<Amount
                      {plan}
                      locale={l}
                      {base}
                    />{/key}{/if}
                <small
                  >{l === 'en'
                    ? 'Cancellation ends your sponsorship. Revoking the mandate also withdraws permission to collect payments. Both stop future charges.'
                    : l === 'el'
                      ? 'Η ακύρωση τερματίζει την αναδοχή. Η ανάκληση αφαιρεί και την άδεια χρέωσης. Και οι δύο επιλογές σταματούν τις επόμενες χρεώσεις.'
                      : 'Bei einer Kündigung endet die Patenschaft. Beim Widerruf entziehst du zusätzlich die Einzugserlaubnis. Beides stoppt künftige Abbuchungen.'}</small
                >
                {#each ['cancel', 'revoke'] as action (action)}
                  <form method="POST" action={base + '/zahlungen'}>
                    <input type="hidden" name="contract" value={plan.id} />
                    <ConfirmButton
                      label={action === 'cancel' ? t.stop : c.revoke}
                      action={action === 'cancel' ? t.confirm : c.confirm}
                      locale={l}
                      value={action}
                      question={(plan.name ?? messages[l].colony) +
                        ' · ' +
                        placeName(plan.location, l) +
                        '\n\n' +
                        c.effect +
                        '\n\n' +
                        t.until +
                        ' · ' +
                        when(l, plan.paidEnd)}
                    />
                  </form>
                {/each}
              </div>
            </details>
          {/if}
        </div>
      {:else}{#if !data.direct}<a href={data.prefix + '/patenschaft'}>{t.sponsor} →</a>{/if}{/each}
    </div>
    <Direct {data} />
  </section>
  <section class="paper">
    <h2>
      {data.direct?.history?.length
        ? l === 'en'
          ? 'One-time online donations'
          : l === 'el'
            ? 'Εφάπαξ διαδικτυακές δωρεές'
            : 'Einmalige Online-Spenden'
        : labels[1]}
    </h2>
    <div class="scroll">
      {@render rows(data.singles.payments, false)}<HistoryLinks
        next={data.singles.next}
        param="once"
      />
    </div>
  </section>
  <details
    class="paper"
    id="verlauf"
    open={custom ||
      page.url.searchParams.has('month') ||
      page.url.searchParams.has('period') ||
      page.url.searchParams.has('before') ||
      page.url.hash === '#verlauf'}
    {@attach disclosure}
  >
    <summary>{t.history}</summary>
    <div>
      <div class="filters" data-sveltekit-noscroll>
        <a
          href={base + '/zahlungen?month=1'}
          aria-current={!custom && data.range ? 'true' : undefined}>{i.month}</a
        >
        <a href="?period=all" aria-current={!data.range ? 'true' : undefined}>{i.all}</a>
        <form method="GET" action={base + '/zahlungen'} data-sveltekit-noscroll>
          <label
            >{i.from}<input
              type="date"
              name="from"
              required
              value={data.range?.from ?? ''}
            /></label
          >
          <label>{i.to}<input type="date" name="to" required value={data.range?.to ?? ''} /></label>
          <button>{i.apply}</button>
        </form>
      </div>
      <div class="summary">
        {#each data.amounts as amount (amount.currency)}
          <div>
            <strong>{money(l, amount.total, amount.currency)}</strong> · {t.total}
            <small
              >{i.paid}
              {money(l, amount.settled, amount.currency)} · {i.refunds}
              {money(l, amount.refunds, amount.currency)}</small
            >
          </div>
        {:else}
          <strong>{money(l, 0, data.currency)}</strong> · {t.total}
        {/each}
      </div>
      <div class="scroll">{@render rows(data.payments, true)}<HistoryLinks next={data.next} /></div>
      <small>{i.note}</small>
    </div>
  </details>
  <small>{t.certificate}</small>
</div>

<style>
  .donations {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
    font-size: var(--kh-size-body);
  }
  .heading,
  .filters,
  .filters form,
  .archive-link {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
  }
  .heading {
    justify-content: space-between;
  }
  .heading h1 {
    margin: 0;
    font-size: var(--kh-size-account);
    overflow-wrap: anywhere;
  }
  .archive-link {
    gap: 6px;
    color: var(--kh-text-accent);
  }
  .donations .paper {
    padding: 16px clamp(12px, 2cqw, 24px);
  }
  h2,
  summary {
    font: 600 var(--kh-size-entry)/1.2 var(--kh-family-display);
    margin: 0 0 6px;
  }
  summary::after {
    content: '+';
    margin-left: auto;
  }
  details[open] summary::after {
    content: '−';
  }
  summary {
    width: 100%;
    cursor: pointer;
    margin: 0;
    color: var(--kh-text-accent);
  }
  .scroll {
    max-height: min(44vh, 370px);
    overflow: auto;
  }
  .plan,
  .payment {
    display: grid;
    align-items: center;
    gap: 10px;
    padding: 12px 0;
    font-variant-numeric: tabular-nums;
    overflow-wrap: anywhere;
  }
  .plan {
    grid-template-columns: 1fr 1.2fr 1fr 1fr;
  }
  .payment {
    grid-template-columns: 7rem 1fr auto;
  }
  .payment .value {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: end;
    gap: 2px;

    text-align: right;
    font-weight: 700;
    text-decoration: none;
  }
  .plan + .plan,
  .payment + .payment {
    border-top: 1px solid var(--kh-border-divider);
  }
  small {
    display: block;
    color: var(--kh-text-secondary);
    font-size: var(--kh-size-small);
    font-weight: 450;
    line-height: 1.45;
  }
  .plan a,
  .payment span a {
    display: inline;
    min-height: 0;
    color: var(--kh-text-accent);
  }
  .filters button {
    width: auto;
  }
  .plan small a {
    font-weight: 500;
    color: inherit;
    text-decoration: underline;
  }
  .plan small {
    margin-top: 4px;
  }
  .controls summary {
    color: var(--kh-text-accent);
    font-weight: 700;
    cursor: pointer;
  }
  .controls[open] {
    grid-column: 1/-1;
    width: 100%;
  }
  .controls > div {
    background: var(--kh-palette-mist);
    border-radius: 1rem;
    padding: 1rem;
    display: flex;
    align-items: center;
    gap: 0.8rem;
    flex-wrap: wrap;
    text-align: left;
  }
  .controls small {
    flex: 1 1 16rem;
  }
  .controls {
    text-align: right;
    justify-self: end;
  }
  .controls form {
    margin: 0;
    display: block;
  }
  .controls :global(button.pill) {
    background: transparent;
    color: var(--kh-text-accent);
    padding: 4px;
    font-size: var(--kh-size-small);
    min-height: 32px;
  }
  .controls :global(button.pill:hover) {
    text-decoration: underline;
  }
  .filters {
    margin: 14px 0;
  }
  .filters [aria-current] {
    color: var(--kh-text-accent);
  }
  .filters form {
    margin-left: auto;
    align-items: end;
  }
  .filters label {
    font-size: var(--kh-size-small);
    max-width: 100%;
  }
  .filters input,
  .filters button {
    padding: 8px;
    display: block;
    font-size: var(--kh-size-label);
    max-width: 100%;
  }
  .summary {
    background: var(--kh-surface-private);
    padding: 12px;
    border-radius: 14px;
  }
  @container (max-width:760px) {
    .plan {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    }
    .payment {
      grid-template-columns: auto 1fr auto;
      font-size: var(--kh-size-small);
      gap: 6px;
    }
    .filters form {
      display: grid;
      width: 100%;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
      margin: 0;
    }
    .filters label {
      min-width: 0;
    }
    .filters input {
      width: 100%;
      min-width: 0;
      font-size: var(--kh-size-body);
      padding-inline: 5px;
      min-height: 44px;
    }
    .filters button {
      grid-column: 1 / -1;
      width: 100%;
    }
    .controls :global(button.pill) {
      font-size: var(--kh-size-small);
    }
    .plan > div:nth-child(2) {
      justify-self: end;
    }
  }
</style>
